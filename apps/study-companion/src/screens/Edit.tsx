import { Fragment, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { AppBar, Card, InfoBox, Screen } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { PaperDot } from '../components/Status';
import { toast } from '../components/Toast';
import { TagEditor } from '../components/TopicEdit';
import { PlanSettingsCard } from '../components/PlanSettingsCard';
import { saveOverride } from '../data/actions';
import { useEngine, type EngineState } from '../data/engine';
import { capacityOf, roundOf, type Round } from '../domain/allocate';
import { dayOfWeek, formatLong, formatMonth, formatShort, isISODate } from '../domain/dates';
import {
  applyOverride,
  mergeVisibleOrder,
  moveTopic,
  movedTopics,
  orderFor,
  validateTopicEdit,
  withOrder,
  withoutTopicEdits,
  type PlanOverride,
} from '../domain/planOverride';
import { phaseSchedule, type ScheduledItem } from '../domain/schedule';
import { completedOn, phaseStatus } from '../domain/status';
import { daysInMonth, dayInfo, isCompleted, monthOf } from '../domain/today';
import { useHideCompleted } from '../data/hooks';
import { HideCompletedToggle } from '../components/HideCompleted';
import type { Phase, Seed } from '../domain/types';

type PaperChoice = 1 | 2 | 'both';
const ROUND_TABS: { round: Round; label: string; phaseId: number }[] = [
  { round: 'learn', label: 'Learn', phaseId: 1 },
  { round: 'r1', label: 'R1', phaseId: 2 },
  { round: 'r2', label: 'R2', phaseId: 3 },
  { round: 'r3', label: 'R3', phaseId: 4 },
];

const shortName = (n: string) => n.split(/[:(]/)[0].trim();

// ---------- Preview of a plan change ----------

interface Preview {
  next: PlanOverride;
  nextSeed: Seed;
  before: ReturnType<typeof phaseStatus>;
  after: ReturnType<typeof phaseStatus>;
}

function preview(e: EngineState, phase: Phase, next: PlanOverride): Preview {
  const nextSeed = applyOverride(e.base, next);
  // Phase 4 has no engine; compare Phase 3 there is no point, so status is null.
  return {
    next,
    nextSeed,
    before: phaseStatus(e.seed, phase, e.progress, e.off, e.today),
    after: phaseStatus(nextSeed, phase, e.progress, e.off, e.today),
  };
}

function PreviewTable({ p, topicId, phase, e }: { p: Preview; topicId?: string; phase: Phase; e: EngineState }) {
  const startOf = (seed: Seed) => (topicId ? phaseSchedule(seed, phase, [1, 2], e.off).find((x) => x.id === topicId) : undefined);
  const a = startOf(e.seed);
  const b = startOf(p.nextSeed);
  return (
    <table className="w-full text-[14px] tabular">
      <thead>
        <tr className="text-left text-muted">
          <th className="py-0.5 font-semibold" scope="col"></th>
          <th className="py-0.5 font-semibold" scope="col">Before</th>
          <th className="py-0.5 font-semibold" scope="col">After</th>
        </tr>
      </thead>
      <tbody>
        {a && b && (
          <tr>
            <th scope="row" className="py-0.5 text-left font-normal">This topic</th>
            <td>
              {formatShort(a.start)}
              {a.finish !== a.start && ` – ${formatShort(a.finish)}`}
            </td>
            <td className="font-semibold">
              {formatShort(b.start)}
              {b.finish !== b.start && ` – ${formatShort(b.finish)}`}
            </td>
          </tr>
        )}
        {p.before && p.after && (
          <>
            <tr>
              <th scope="row" className="py-0.5 text-left font-normal">Phase {phase.id} finish</th>
              <td>{formatShort(p.before.worst.projectedFinish)}</td>
              <td className="font-semibold">{formatShort(p.after.worst.projectedFinish)}</td>
            </tr>
            <tr>
              <th scope="row" className="py-0.5 text-left font-normal">Buffer</th>
              <td>{p.before.buffer} days</td>
              <td className={`font-semibold ${p.after.buffer < p.before.buffer ? 'text-mark-red' : ''}`}>{p.after.buffer} days</td>
            </tr>
          </>
        )}
      </tbody>
    </table>
  );
}

// ---------- Screen ----------

export function EditScreen() {
  const e = useEngine();
  return (
    <>
      <AppBar title="Edit Plan" back="today" />
      <Screen>{e && <EditBody e={e} />}</Screen>
    </>
  );
}

function EditBody({ e }: { e: EngineState }) {
  const currentRound = roundOf(e.day.phase.id);
  const [round, setRound] = useState<Round>(currentRound);
  const [paper, setPaper] = useState<PaperChoice>('both');
  const phase = e.seed.meta.phases.find((p) => p.id === ROUND_TABS.find((r) => r.round === round)!.phaseId)!;
  const papers: (1 | 2)[] = paper === 'both' ? [2, 1] : [paper];

  const [hide] = useHideCompleted();
  const full = useMemo(() => phaseSchedule(e.seed, phase, papers, e.off).filter((x) => x.kind === 'topic'), [e.seed, phase, paper, e.off]); // eslint-disable-line react-hooks/exhaustive-deps
  const all = useMemo(() => (hide ? full.filter((x) => !isCompleted(e.progress.get(x.id), round)) : full), [full, hide, e.progress, round]);
  const hiddenCount = full.length - all.length;
  const edited = useMemo(() => movedTopics(e.base, e.override), [e.base, e.override]);

  // Drag and drop state
  const [drag, setDrag] = useState<{ id: string; over: number } | null>(null);
  const [pending, setPending] = useState<{ id: string; preview: Preview } | null>(null);
  const [calendarFor, setCalendarFor] = useState<ScheduledItem | null>(null);
  const [editFor, setEditFor] = useState<ScheduledItem | null>(null);

  const rowsRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const rectsRef = useRef<{ id: string; mid: number }[]>([]);

  const display = useMemo(() => {
    if (!drag) return pending ? phaseSchedule(pending.preview.nextSeed, phase, papers, e.off).filter((x) => x.kind === 'topic' && (!hide || !isCompleted(e.progress.get(x.id), round))) : all;
    const moving = all.find((x) => x.id === drag.id)!;
    const rest = all.filter((x) => x.id !== drag.id);
    return [...rest.slice(0, drag.over), moving, ...rest.slice(drag.over)];
  }, [all, drag, pending, phase, papers, e.off]); // eslint-disable-line react-hooks/exhaustive-deps

  const startDrag = (ev: RPointerEvent, id: string) => {
    ev.preventDefault();
    (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
    setPending(null);
    rectsRef.current = all
      .filter((x) => x.id !== id)
      .map((x) => {
        const r = rowsRef.current.get(x.id)!.getBoundingClientRect();
        return { id: x.id, mid: r.top + r.height / 2 + window.scrollY };
      });
    setDrag({ id, over: all.findIndex((x) => x.id === id) });
  };

  const moveDrag = (ev: RPointerEvent) => {
    if (!drag) return;
    const y = ev.clientY + window.scrollY;
    let over = rectsRef.current.findIndex((r) => y < r.mid);
    if (over < 0) over = rectsRef.current.length;
    if (over !== drag.over) setDrag({ ...drag, over });
    // Auto-scroll near the edges.
    const edge = 90;
    if (ev.clientY < edge + 56) window.scrollBy(0, -12);
    else if (ev.clientY > window.innerHeight - edge - 64) window.scrollBy(0, 12);
  };

  const endDrag = () => {
    if (!drag) return;
    const moving = all.find((x) => x.id === drag.id)!;
    const visibleOrder = display.filter((x) => x.paper === moving.paper).map((x) => x.id);
    setDrag(null);
    const current = orderFor(e.seed, phase, moving.paper);
    // Hidden (completed) topics keep their places; the visible ones take the remaining slots in their new order.
    const finalList = mergeVisibleOrder(current, visibleOrder);
    // Topics of this paper not shown (none for topics; practice sets are not in the order lists) keep their place.
    if (finalList.join() === current.join()) return;
    const next = withOrder(e.override, phase, moving.paper, finalList);
    setPending({ id: moving.id, preview: preview(e, phase, next) });
  };

  const roundOrderIsEdited = (p: 1 | 2) => orderFor(e.seed, phase, p).join() !== orderFor(e.base, phase, p).join();

  let lastDate = '';
  return (
    <>
      <PlanSettingsCard e={e} />
      <div role="radiogroup" aria-label="Round" className="grid grid-cols-4 gap-1 rounded-xl border border-line bg-white p-1">
        {ROUND_TABS.map((r) => (
          <button
            key={r.round}
            role="radio"
            aria-checked={round === r.round}
            onClick={() => {
              setRound(r.round);
              setPending(null);
            }}
            className={`min-h-11 rounded-lg text-[15px] font-semibold ${round === r.round ? 'bg-primary text-white' : 'text-ink'}`}
          >
            {r.label}
            {r.round === currentRound && <span className={`block text-[10px] font-normal ${round === r.round ? 'text-white/80' : 'text-muted'}`}>now</span>}
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="Paper" className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-line bg-white p-1">
        {(['both', 1, 2] as const).map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={paper === p}
            onClick={() => {
              setPaper(p);
              setPending(null);
            }}
            className={`min-h-11 rounded-lg text-[15px] font-semibold ${paper === p ? 'bg-primary text-white' : 'text-ink'}`}
          >
            {p === 'both' ? 'Both' : `Paper ${p === 1 ? 'I' : 'II'}`}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <HideCompletedToggle hidden={hiddenCount} />
      </div>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted">
        <span className="flex items-center gap-1">
          <Icon name="grip" size={14} /> Drag to reorder
        </span>
        <span>· Long-press: calendar</span>
        <span>· Tap: edit details</span>
      </p>
      <p className="mt-1 text-[13px] text-muted">
        Phase {phase.id}: {phase.name} · {formatShort(phase.start)} – {formatShort(phase.end)}
      </p>

      <Card className="mt-2 overflow-hidden">
        <ul className={`divide-y divide-line ${drag ? 'select-none' : ''}`} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => setDrag(null)}>
          {display.map((x) => {
            const showDate = !drag && x.start !== lastDate;
            lastDate = x.start;
            const done = !!completedOn(e.progress.get(x.id), round);
            const isDragging = drag?.id === x.id;
            const isPending = pending?.id === x.id;
            return (
              <Fragment key={x.id}>
                {showDate && (
                  <li className="bg-page px-4 py-1.5 text-[13px] font-bold text-muted" aria-hidden="true">
                    {formatShort(x.start)}
                  </li>
                )}
                <EditRow
                  x={x}
                  done={done}
                  edited={edited.has(x.id)}
                  dragging={isDragging}
                  highlight={isPending}
                  rowRef={(el) => (el ? rowsRef.current.set(x.id, el) : rowsRef.current.delete(x.id))}
                  onGrip={(ev) => startDrag(ev, x.id)}
                  onLongPress={() => setCalendarFor(x)}
                  onTap={() => setEditFor(x)}
                />
              </Fragment>
            );
          })}
        </ul>
      </Card>

      {round === 'learn' && <p className="mt-2 text-[13px] text-muted">The seven practice sets stay after the last Paper I topic.</p>}

      {([2, 1] as const).some(roundOrderIsEdited) && (
        <button
          type="button"
          onClick={async () => {
            let next = e.override;
            for (const p of [1, 2] as const) next = withOrder(next, phase, p, orderFor(e.base, phase, p));
            await saveOverride(next, `Reset ${round.toUpperCase()} order`);
            toast(`${ROUND_TABS.find((r) => r.round === round)!.label} order reset to the original plan`, { undo: true });
          }}
          className="mt-3 min-h-11 text-[15px] font-semibold text-mark-red"
        >
          Reset this round's order to the original plan
        </button>
      )}

      <div className="mt-4">
        <InfoBox>Edits are saved on top of the original plan: progress stays with each topic, and everything can be undone or reset in Settings.</InfoBox>
      </div>

      {pending && (
        <div className="pb-safe fixed inset-x-0 bottom-16 z-30 mx-auto max-w-[640px] px-3 pb-2">
          <div className="rounded-2xl border border-line bg-white p-3 shadow-xl">
            <p className="text-[15px] font-semibold text-ink">Save new order?</p>
            <PreviewTable p={pending.preview} topicId={pending.id} phase={phase} e={e} />
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setPending(null)} className="min-h-11 flex-1 rounded-xl border border-line font-semibold text-ink">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await saveOverride(pending.preview.next, 'Reorder topics');
                  toast('New order saved', { undo: true });
                  setPending(null);
                }}
                className="min-h-11 flex-1 rounded-xl bg-primary font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {calendarFor && <CalendarMoveSheet e={e} phase={phase} item={calendarFor} onClose={() => setCalendarFor(null)} />}
      {editFor && <EditTopicSheet e={e} phase={phase} item={editFor} round={round} onClose={() => setEditFor(null)} />}
    </>
  );
}

function EditRow({
  x,
  done,
  edited,
  dragging,
  highlight,
  rowRef,
  onGrip,
  onLongPress,
  onTap,
}: {
  x: ScheduledItem;
  done: boolean;
  edited: boolean;
  dragging: boolean;
  highlight: boolean;
  rowRef: (el: HTMLLIElement | null) => void;
  onGrip: (ev: RPointerEvent) => void;
  onLongPress: () => void;
  onTap: () => void;
}) {
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const clear = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clear, []);

  return (
    <li
      ref={rowRef}
      className={`flex items-center gap-1 bg-white pr-2 ${dragging ? 'relative z-10 scale-[1.02] shadow-lg ring-2 ring-primary' : ''} ${highlight ? 'bg-primary-soft' : ''}`}
    >
      <button
        type="button"
        aria-label={`Drag to reorder ${x.name}`}
        onPointerDown={onGrip}
        className="grid h-14 w-11 shrink-0 cursor-grab touch-none place-items-center text-muted active:cursor-grabbing"
      >
        <Icon name="grip" size={20} />
      </button>
      <button
        type="button"
        onPointerDown={(ev) => {
          fired.current = false;
          start.current = { x: ev.clientX, y: ev.clientY };
          clear();
          timer.current = window.setTimeout(() => {
            fired.current = true;
            navigator.vibrate?.(15);
            onLongPress();
          }, 450);
        }}
        onPointerMove={(ev) => {
          if (start.current && Math.hypot(ev.clientX - start.current.x, ev.clientY - start.current.y) > 8) clear();
        }}
        onPointerUp={clear}
        onPointerLeave={clear}
        onContextMenu={(ev) => ev.preventDefault()}
        onClick={() => {
          if (fired.current) return;
          onTap();
        }}
        className="min-w-0 flex-1 py-2 text-left select-none [-webkit-touch-callout:none]"
      >
        <span className="flex items-center gap-2">
          <PaperDot paper={x.paper} />
          <span className={`text-[16px] leading-snug font-semibold ${done ? 'text-muted line-through decoration-1' : 'text-ink'}`}>{shortName(x.name)}</span>
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 pl-[18px] text-[13px] text-muted tabular">
          <span>{x.id}</span>
          <span>
            · {formatShort(x.start)}
            {x.finish !== x.start && ` – ${formatShort(x.finish)}`}
          </span>
          {edited && <span className="rounded bg-[#f1e8fb] px-1.5 font-semibold text-star">edited</span>}
        </span>
      </button>
      <button type="button" aria-label={`Open calendar to move ${x.name}`} onClick={onLongPress} className="grid h-11 w-10 shrink-0 place-items-center rounded-full text-primary active:bg-primary-soft">
        <Icon name="calendar" size={20} />
      </button>
    </li>
  );
}

// ---------- Calendar: drag the topic onto a date ----------

function CalendarMoveSheet({ e, phase, item, onClose }: { e: EngineState; phase: Phase; item: ScheduledItem; onClose: () => void }) {
  const months = useMemo(() => {
    const out: string[] = [];
    for (let m = monthOf(phase.start); m <= phase.end; m = monthOf(addMonth(m))) out.push(m);
    return out;
  }, [phase]);
  const [month, setMonth] = useState(() => (months.includes(monthOf(item.start)) ? monthOf(item.start) : months[0]));
  const [target, setTarget] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  const result = target ? moveTopic(e.seed, phase, item.id, target, e.off) : null;
  const p = result ? preview(e, phase, withOrder(e.override, phase, item.paper, result.order)) : null;
  const unchanged = !!result && result.order.join() === orderFor(e.seed, phase, item.paper).join();

  const dateAt = (x: number, y: number): string | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-date]') as HTMLElement | null;
    return el?.dataset.date ?? null;
  };

  const n = daysInMonth(month);
  const lead = (dayOfWeek(month) + 6) % 7;
  const days = Array.from({ length: n }, (_, i) => `${month.slice(0, 8)}${String(i + 1).padStart(2, '0')}`);
  const mi = months.indexOf(month);

  return (
    <Sheet
      open
      title="Move to a date"
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-xl border border-line font-semibold text-ink">
            Cancel
          </button>
          <button
            type="button"
            disabled={!result || unchanged}
            onClick={async () => {
              if (!p || !result) return;
              await saveOverride(p.next, `Move ${item.id}`);
              toast(`${shortName(item.name)} now starts ${formatShort(result.startDate)}`, { undo: true });
              onClose();
            }}
            className="min-h-12 flex-1 rounded-xl bg-primary font-semibold text-white disabled:opacity-40"
          >
            Move topic
          </button>
        </div>
      }
    >
      <p className="text-[14px] text-muted">Drag the topic onto a day (or tap a day).</p>
      <div
        role="button"
        tabIndex={0}
        aria-label={`${item.name}. Drag onto a date.`}
        onPointerDown={(ev) => {
          (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
          setDragPos({ x: ev.clientX, y: ev.clientY });
        }}
        onPointerMove={(ev) => {
          if (!dragPos) return;
          setDragPos({ x: ev.clientX, y: ev.clientY });
          setHover(dateAt(ev.clientX, ev.clientY));
        }}
        onPointerUp={(ev) => {
          if (!dragPos) return;
          const d = dateAt(ev.clientX, ev.clientY);
          setDragPos(null);
          setHover(null);
          if (d && d >= phase.start && d <= phase.end) setTarget(d);
        }}
        className="mt-2 flex min-h-12 cursor-grab touch-none items-center select-none gap-2 rounded-xl border-2 border-dashed border-primary bg-primary-soft px-3 text-[15px] font-semibold text-primary"
      >
        <Icon name="grip" size={18} />
        <PaperDot paper={item.paper} />
        <span className="flex-1">{shortName(item.name)}</span>
        <span className="text-[12px] font-normal">now {formatShort(item.start)}</span>
      </div>
      {dragPos && (
        <div
          className="pointer-events-none fixed z-[60] rounded-lg bg-primary px-3 py-1.5 text-[13px] font-semibold text-white shadow-lg"
          style={{ left: dragPos.x - 40, top: dragPos.y - 44 }}
          aria-hidden="true"
        >
          {shortName(item.name)}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2">
        <button type="button" aria-label="Previous month" disabled={mi <= 0} onClick={() => setMonth(months[mi - 1])} className="grid h-10 w-10 place-items-center rounded-lg border border-line disabled:opacity-40">
          <Icon name="chevronLeft" size={18} />
        </button>
        <p className="flex-1 text-center text-[16px] font-bold text-ink">{formatMonth(month)}</p>
        <button type="button" aria-label="Next month" disabled={mi >= months.length - 1} onClick={() => setMonth(months[mi + 1])} className="grid h-10 w-10 place-items-center rounded-lg border border-line disabled:opacity-40">
          <Icon name="chevronRight" size={18} />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-[12px] font-semibold text-muted" aria-hidden="true">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`l${i}`} />
        ))}
        {days.map((d) => {
          const inPhase = d >= phase.start && d <= phase.end;
          const info = dayInfo(e.seed.meta.phases, d, e.off);
          const study = inPhase && (info.type === 'study' || info.type === 'buffer' || info.type === 'final') && (!info.dayKind || info.dayKind === 'study');
          const isTarget = d === target;
          const isNow = d === item.start;
          return (
            <button
              key={d}
              type="button"
              data-date={inPhase ? d : undefined}
              disabled={!inPhase}
              aria-label={`${formatShort(d)}${study ? '' : ' (not a normal study day)'}`}
              onClick={() => setTarget(d)}
              className={`h-11 rounded-lg text-[15px] font-semibold tabular ${
                isTarget ? 'bg-primary text-white' : hover === d ? 'bg-primary-soft ring-2 ring-primary' : study ? 'bg-white text-ink ring-1 ring-line' : inPhase ? 'bg-field text-muted' : 'text-faint'
              } ${isNow && !isTarget ? 'ring-2 ring-mark-amber' : ''}`}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-[12px] text-muted">Orange ring: current start. Grey days are Sundays, rest, clinic or special days; a topic dropped there starts on the next study day.</p>

      {result && p && (
        <div className="mt-3 rounded-xl bg-info-bg px-3 py-2.5 text-[14px] text-ink">
          {unchanged ? (
            <p>The topic already starts there.</p>
          ) : (
            <>
              <p className="mb-1">
                Will start <b>{formatLong(result.startDate)}</b>
                {result.approximate && ' (closest possible)'}.
              </p>
              <PreviewTable p={p} topicId={item.id} phase={phase} e={e} />
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

function addMonth(firstOfMonth: string): string {
  const y = Number(firstOfMonth.slice(0, 4));
  const m = Number(firstOfMonth.slice(5, 7));
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
}

// ---------- Tap: edit details ----------

function EditTopicSheet({ e, phase, item, round, onClose }: { e: EngineState; phase: Phase; item: ScheduledItem; round: Round; onClose: () => void }) {
  const baseTopic = e.base.topics.find((t) => t.id === item.id)!;
  const topic = e.seed.topics.find((t) => t.id === item.id)!;
  const [name, setName] = useState(topic.name);
  // Duration is shown in study days (at the topic's Learn-phase daily time); stored as the plan's internal estimate.
  const perDay = capacityOf(e.seed.meta.phases[0], item.paper);
  const toDays = (h: number) => Math.round((h / perDay) * 10) / 10;
  const [days, setDays] = useState(String(toDays(topic.hours)));
  const [subject, setSubject] = useState(topic.subject);
  const [start, setStart] = useState(item.start);
  const subjects = useMemo(() => [...new Set(e.seed.topics.map((t) => t.subject))].sort(), [e.seed.topics]);

  const daysNum = Number(days);
  const untouched = daysNum === toDays(topic.hours);
  const h = untouched ? topic.hours : Math.round(daysNum * perDay * 100) / 100;
  const edit = {
    ...(name.trim() !== baseTopic.name ? { name: name.trim() } : {}),
    ...(h !== baseTopic.hours ? { hours: h } : {}),
    ...(subject.trim() !== baseTopic.subject ? { subject: subject.trim() } : {}),
  };
  const errors = validateTopicEdit({ name, hours: h, subject }).map((m) => (m.startsWith('Hours') ? 'Duration must be at least half a day' : m));
  const { [item.id]: _old, ...otherEdits } = e.override.topics ?? {};
  let next: PlanOverride = { ...e.override, topics: Object.keys(edit).length ? { ...otherEdits, [item.id]: edit } : otherEdits };
  let moved: ReturnType<typeof moveTopic> = null;
  if (!errors.length && isISODate(start) && start !== item.start) {
    moved = moveTopic(applyOverride(e.base, next), phase, item.id, start, e.off);
    if (moved) next = withOrder(next, phase, item.paper, moved.order);
  }
  const changed = JSON.stringify(next) !== JSON.stringify(e.override);
  const p = !errors.length && changed ? preview(e, phase, next) : null;
  const isEdited = !!e.override.topics?.[item.id] || !!e.override.tags?.[item.id];

  return (
    <Sheet
      open
      title="Edit topic"
      onClose={onClose}
      footer={
        <div className="flex gap-3">
          <button type="button" onClick={onClose} className="min-h-12 flex-1 rounded-xl border border-line font-semibold text-ink">
            Cancel
          </button>
          <button
            type="button"
            disabled={!p}
            onClick={async () => {
              if (!p) return;
              await saveOverride(p.next, `Edit ${item.id}`);
              toast(`${item.id} saved`, { undo: true });
              onClose();
            }}
            className="min-h-12 flex-1 rounded-xl bg-primary font-semibold text-white disabled:opacity-40"
          >
            Save changes
          </button>
        </div>
      }
    >
      <p className="text-[13px] text-muted">
        {item.id} · Paper {item.paper === 1 ? 'I' : 'II'} · {topic.group}
      </p>

      <label className="mt-3 block">
        <span className="mb-1 block text-[15px] font-semibold text-ink">Name</span>
        <input value={name} onChange={(ev) => setName(ev.target.value)} className="h-12 w-full rounded-xl border border-line bg-white px-3 text-[16px]" />
      </label>

      <div className="mt-3">
        <span className="mb-1 block text-[15px] font-semibold text-ink">Duration (study days to learn)</span>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Half a day less" onClick={() => setDays(String(Math.max(0.5, Math.round(((Number(days) || 0) - 0.5) * 10) / 10)))} className="grid h-12 w-12 place-items-center rounded-xl border border-line text-[22px] font-semibold">
            −
          </button>
          <input
            inputMode="decimal"
            value={days}
            onChange={(ev) => setDays(ev.target.value.replace(',', '.'))}
            aria-label="Study days"
            className="h-12 w-24 rounded-xl border border-line bg-white px-3 text-center text-[18px] font-semibold tabular"
          />
          <button type="button" aria-label="Half a day more" onClick={() => setDays(String(Math.round(((Number(days) || 0) + 0.5) * 10) / 10))} className="grid h-12 w-12 place-items-center rounded-xl border border-line text-[22px] font-semibold">
            +
          </button>
          <span className="text-[13px] text-muted">original {toDays(baseTopic.hours)} days</span>
        </div>
        {round !== 'learn' && <p className="mt-1 text-[12px] text-muted">Revision time is a share of the learning time, so changing it also changes R1, R2 and R3.</p>}
      </div>

      <label className="mt-3 block">
        <span className="mb-1 block text-[15px] font-semibold text-ink">Subject</span>
        <input list="subjects" value={subject} onChange={(ev) => setSubject(ev.target.value)} className="h-12 w-full rounded-xl border border-line bg-white px-3 text-[16px]" />
        <datalist id="subjects">
          {subjects.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </label>

      <label className="mt-3 block">
        <span className="mb-1 block text-[15px] font-semibold text-ink">
          Start date ({ROUND_TABS.find((r) => r.round === round)!.label})
        </span>
        <input type="date" value={start} min={phase.start} max={phase.end} onChange={(ev) => setStart(ev.target.value)} className="h-12 w-full rounded-xl border border-line bg-white px-3 text-[16px]" />
        {moved?.approximate && <span className="mt-1 block text-[13px] text-mark-amber-ink">Closest possible start: {formatLong(moved.startDate)}</span>}
      </label>

      <div className="mt-4">
        <span className="mb-1 block text-[15px] font-semibold text-ink">Tags</span>
        <TagEditor topic={{ ...topic, learnOrder: null, reviseOrder: null }} />
      </div>

      {errors.length > 0 && <p className="mt-3 text-[14px] font-semibold text-mark-red">{errors.join('. ')}</p>}
      {p && (
        <div className="mt-4 rounded-xl bg-info-bg px-3 py-2.5">
          <p className="mb-1 text-[14px] font-semibold text-ink">Preview</p>
          <PreviewTable p={p} topicId={item.id} phase={phase} e={e} />
        </div>
      )}

      {isEdited && (
        <button
          type="button"
          onClick={async () => {
            await saveOverride(withoutTopicEdits(e.override, item.id), `Reset ${item.id}`);
            toast(`${item.id}: name, duration, subject and tags reset`, { undo: true });
            onClose();
          }}
          className="mt-3 min-h-11 text-[15px] font-semibold text-mark-red"
        >
          Reset name, duration, subject and tags
        </button>
      )}
    </Sheet>
  );
}
