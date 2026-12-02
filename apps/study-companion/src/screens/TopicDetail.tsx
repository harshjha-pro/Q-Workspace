import { useEffect, useRef, useState } from 'react';
import { AppBar, Card, InfoBox, Screen, SectionTitle } from '../components/Chrome';
import { Icon, type IconName } from '../components/Icon';
import { DueChip, tickDateLabel, topicMeta } from '../components/TopicBits';
import { toast } from '../components/Toast';
import { MoveSheet, TagEditor } from '../components/TopicEdit';
import { today, updateProgress } from '../data/actions';
import { useProgress, useTopic } from '../data/hooks';
import { useEngine } from '../data/engine';
import { formatDayMonthYear, formatShort } from '../domain/dates';
import { nextRevision } from '../domain/today';
import { dueState } from '../domain/schedule';
import type { Round } from '../domain/allocate';
import { LEARN_STATE_LABELS, setLearnState, setMark, ticks, toggleTick } from '../domain/progress';
import type { LearnState, Mark, Progress, TopicRecord } from '../domain/types';
import { navigate } from '../router';

const STATE_CHIP: Record<LearnState, string> = {
  0: 'bg-field text-muted border-line',
  1: 'bg-info-bg text-primary border-[#bcd6f6]',
  2: 'bg-ok-bg text-ok border-ok-line',
};

function ActionButton({ icon, label, onClick, primary, sub }: { icon: IconName; label: string; onClick: () => void; primary?: boolean; sub?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl px-4 text-[17px] font-semibold ${
        primary ? 'bg-primary text-white active:bg-navy' : 'border border-line bg-white text-ink active:bg-field'
      }`}
    >
      <Icon name={icon} size={22} className={primary ? '' : 'text-primary'} />
      <span>
        {label}
        {sub && <span className="block text-[13px] font-normal opacity-80">{sub}</span>}
      </span>
    </button>
  );
}

const MARK_BUTTONS: { v: Mark; label: string; on: string; off: string }[] = [
  { v: 'green', label: 'GREEN', on: 'bg-mark-green text-white border-mark-green', off: 'text-mark-green border-mark-green' },
  { v: 'amber', label: 'AMBER', on: 'bg-mark-amber text-ink border-mark-amber', off: 'text-mark-amber-ink border-mark-amber' },
  { v: 'red', label: 'RED', on: 'bg-mark-red text-white border-mark-red', off: 'text-mark-red border-mark-red' },
];

export function TopicDetailScreen({ id, autoMove = false }: { id: string; autoMove?: boolean }) {
  const topic = useTopic(id);
  const progress = useProgress(id);

  if (topic === undefined || progress === undefined) {
    return <AppBar title="Topic Detail" back="topics" />;
  }
  if (topic === null) {
    return (
      <>
        <AppBar title="Topic Detail" back="topics" />
        <Screen>
          <InfoBox icon="alert">No topic with ID {id}.</InfoBox>
        </Screen>
      </>
    );
  }
  return <TopicDetail topic={topic} progress={progress} autoMove={autoMove} />;
}

function TopicDetail({ topic, progress, autoMove }: { topic: TopicRecord; progress: Progress; autoMove: boolean }) {
  const notesRef = useRef<HTMLTextAreaElement>(null);
  const isHabit = topic.kind === 'habit';

  const change = async (fn: (p: Progress) => Progress, label: string, message?: string) => {
    await updateProgress(topic.id, fn, label);
    if (message) toast(message, { undo: true });
  };

  const learned = progress.learnState === 2;

  return (
    <>
      <AppBar title="Topic Detail" back="topics" />
      <main className="pb-28">
        <section className="border-b border-line bg-white px-4 pt-4 pb-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-[22px] leading-tight font-bold text-ink">{topic.name}</h2>
              <p className="mt-1 text-[15px] text-muted tabular">{topicMeta(topic)}</p>
              <p className="text-[14px] text-muted">
                Paper {topic.paper === 1 ? 'I' : 'II'} · {topic.group}
              </p>
              {!isHabit && <TopDue topicId={topic.id} progress={progress} />}
            </div>
            {!isHabit && (
              <span className={`shrink-0 rounded-lg border px-2.5 py-1 text-[14px] font-semibold ${STATE_CHIP[progress.learnState]}`}>
                {LEARN_STATE_LABELS[progress.learnState]}
              </span>
            )}
          </div>

          {!isHabit && (
            <ul className="mt-4 grid grid-cols-6 gap-1" aria-label="Progress ticks">
              {ticks(progress).map((t) => (
                <li key={t.key}>
                  <button
                    type="button"
                    aria-pressed={t.done}
                    aria-label={`${t.label}: ${t.done ? `done ${tickDateLabel(t.on)}` : 'not done'}. Tap to ${t.done ? 'untick' : 'tick'}.`}
                    onClick={() =>
                      change((p) => toggleTick(p, t.key, today()), `${t.label} tick`, t.done ? `${t.label} unticked` : `${t.label} ticked`)
                    }
                    className="flex min-h-[72px] w-full flex-col items-center gap-1 rounded-xl py-1 active:bg-field"
                  >
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-full ${t.done ? 'bg-mark-green text-white' : 'border-2 border-faint bg-white'}`}
                    >
                      {t.done && <Icon name="check" size={18} strokeWidth={3} />}
                    </span>
                    <span className="text-[13px] font-semibold text-ink">{t.label}</span>
                    <span className="text-[11px] text-muted tabular">{tickDateLabel(t.on)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="px-4">
          {isHabit ? (
            <div className="mt-4">
              <InfoBox>Current affairs is a daily habit, not a scheduled topic. Tick it on Today; each tick credits a share of its {topic.hours} hours.</InfoBox>
            </div>
          ) : (
            <>
              <SectionTitle>Quick Actions</SectionTitle>
              <div className="space-y-2.5">
                {learned ? (
                  <ActionButton
                    icon="check"
                    label="Learned"
                    sub={`on ${progress.learnedOn ? formatShort(progress.learnedOn) : '—'} · tap to undo`}
                    onClick={() => change((p) => setLearnState(p, 1, today()), 'Unmark learned', 'Back to in progress')}
                  />
                ) : (
                  <ActionButton
                    primary
                    icon="check"
                    label="Mark as Learned"
                    onClick={() => change((p) => setLearnState(p, 2, today()), 'Mark learned', 'Nice. Marked learned.')}
                  />
                )}
                {progress.learnState === 0 && (
                  <button
                    type="button"
                    onClick={() => change((p) => setLearnState(p, 1, today()), 'Mark in progress', 'Marked in progress')}
                    className="min-h-11 w-full text-[15px] font-semibold text-primary"
                  >
                    Mark in progress instead
                  </button>
                )}
                {progress.learnState === 1 && (
                  <button
                    type="button"
                    onClick={() => change((p) => setLearnState(p, 0, today()), 'Mark not started', 'Marked not started')}
                    className="min-h-11 w-full text-[15px] font-semibold text-muted"
                  >
                    Reset to not started
                  </button>
                )}
                <ActionButton icon="pencil" label="Add Note" onClick={() => notesRef.current?.focus()} />
                <ActionButton icon="image" label="View Flowchart" onClick={() => navigate(`topics/${topic.id}/flowchart`)} />
                <ActionButton icon="mic" label="Record Voice Note" onClick={() => navigate(`topics/${topic.id}/voice`)} />
              </div>

              <SectionTitle>Mark</SectionTitle>
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Colour mark">
                {MARK_BUTTONS.map((m) => {
                  const on = progress.mark === m.v;
                  return (
                    <button
                      key={m.v}
                      type="button"
                      aria-pressed={on}
                      onClick={() => change((p) => setMark(p, m.v), `Mark ${m.label}`, on ? 'Mark cleared' : `Marked ${m.label}`)}
                      className={`flex min-h-12 items-center justify-center gap-1 rounded-xl border-2 text-[14px] font-bold ${on ? m.on : `bg-white ${m.off}`}`}
                    >
                      {on && <Icon name="check" size={16} strokeWidth={3} />}
                      {m.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={progress.star}
                  onClick={() => change((p) => ({ ...p, star: !p.star }), 'Star', progress.star ? 'Star removed' : 'Starred as high-yield')}
                  className={`flex min-h-12 items-center justify-center gap-1 rounded-xl border-2 border-star text-[14px] font-bold ${
                    progress.star ? 'bg-star text-white' : 'bg-white text-star'
                  }`}
                >
                  <Icon name="star" size={16} fill={progress.star ? 'currentColor' : 'none'} />
                  STAR
                </button>
              </div>
              <p className="mt-2 text-[13px] text-muted">After 10 MCQs: 8+ right GREEN, 5–7 AMBER, 4 or fewer RED.</p>
            </>
          )}

          <SectionTitle>Tags</SectionTitle>
          <TagEditor topic={topic} />

          <SectionTitle>Notes</SectionTitle>
          <NotesBox topicId={topic.id} value={progress.notes} inputRef={notesRef} />

          {!isHabit && (
            <Card className="mt-6 divide-y divide-line">
              <div className="flex min-h-14 items-center justify-between px-4 text-[17px] font-semibold">
                <span>Next Revision</span>
                <NextRevision topicId={topic.id} progress={progress} />
              </div>
              <Schedule topic={topic} progress={progress} autoMove={autoMove} />
            </Card>
          )}
        </div>
      </main>
    </>
  );
}

function NotesBox({ topicId, value, inputRef }: { topicId: string; value: string; inputRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(true);
  const dirty = useRef(false);

  useEffect(() => {
    if (!dirty.current) setText(value);
  }, [value]);

  useEffect(() => {
    if (!dirty.current) return;
    setSaved(false);
    const t = setTimeout(async () => {
      await updateProgress(topicId, (p) => ({ ...p, notes: text }), 'Edit notes', { undoable: false });
      dirty.current = false;
      setSaved(true);
    }, 600);
    return () => clearTimeout(t);
  }, [text, topicId]);

  return (
    <div>
      <label htmlFor="notes" className="sr-only">
        Notes: source, traps, formulas
      </label>
      <textarea
        id="notes"
        ref={inputRef}
        value={text}
        onChange={(e) => {
          dirty.current = true;
          setText(e.target.value);
        }}
        rows={4}
        placeholder="Key points, source, traps, formulas…"
        className="w-full rounded-2xl border border-[#efe4c2] bg-note-bg px-4 py-3 text-[16px] leading-relaxed text-ink placeholder:text-muted focus:ring-2 focus:ring-mark-amber focus:outline-none"
      />
      <p className="mt-1 text-right text-[12px] text-muted" aria-live="polite">
        {saved ? 'Saved on this device' : 'Saving…'}
      </p>
    </div>
  );
}

function NextRevision({ topicId, progress }: { topicId: string; progress: Progress }) {
  const e = useEngine();
  if (!e) return null;
  const next = nextRevision(e.seed, topicId, progress, e.off);
  return (
    <span className="flex items-center gap-2 text-[15px] font-normal text-ink tabular">
      <Icon name="calendar" size={18} className="text-muted" />
      {next ? `${next.round.toUpperCase()} · ${formatDayMonthYear(next.date)}` : 'All rounds done'}
    </span>
  );
}

function TopDue({ topicId, progress }: { topicId: string; progress: Progress }) {
  const e = useEngine();
  const d = e ? dueState(topicId, e.due, progress, e.today) : null;
  return d ? (
    <p className="mt-1.5">
      <DueChip due={d} />
    </p>
  ) : null;
}

const ROUND_ROWS: { key: Round; label: string; on: (p: Progress) => string | null }[] = [
  { key: 'learn', label: 'Learn', on: (p) => (p.learnState === 2 ? p.learnedOn : null) },
  { key: 'r1', label: 'R1 (Phase 2)', on: (p) => p.r1On },
  { key: 'r2', label: 'R2 (Phase 3)', on: (p) => p.r2On },
  { key: 'r3', label: 'R3 (final week)', on: (p) => p.r3On },
];

/** Due date of every round from the schedule, against when it was actually done. */
function Schedule({ topic, progress, autoMove }: { topic: TopicRecord; progress: Progress; autoMove: boolean }) {
  const topicId = topic.id;
  const e = useEngine();
  const d = e?.due.get(topicId);
  const firstOpen = ROUND_ROWS.find((r) => !r.on(progress))?.key ?? null;
  const [moving, setMoving] = useState<Round | null>(autoMove ? firstOpen : null);
  if (!e || !d) return null;
  return (
    <div className="px-4 py-3">
      <p className="mb-1 text-[17px] font-semibold">Schedule</p>
      <table className="w-full text-[14px] tabular">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 font-semibold" scope="col">Round</th>
            <th className="py-1 font-semibold" scope="col">Due</th>
            <th className="py-1 font-semibold" scope="col">Done</th>
            <th className="py-1" scope="col"><span className="sr-only">Move</span></th>
          </tr>
        </thead>
        <tbody>
          {ROUND_ROWS.map((r) => {
            const due = d[r.key];
            const on = r.on(progress);
            const late = !on && due && due < e.today;
            return (
              <tr key={r.key} className="border-t border-line">
                <td className="py-1.5 text-ink">{r.label}</td>
                <td className={`py-1.5 font-semibold ${late ? 'text-mark-red' : 'text-ink'}`}>{due ? formatShort(due) : '—'}{late ? ' · overdue' : ''}</td>
                <td className={`py-1.5 ${on ? 'font-semibold text-ok' : 'text-muted'}`}>{on ? `✓ ${formatShort(on)}` : '—'}</td>
                <td className="py-0.5 text-right">
                  {!on && due && (
                    <button
                      type="button"
                      onClick={() => setMoving(r.key)}
                      aria-label={`Move ${r.label} to another date`}
                      className="min-h-10 rounded-lg px-2 text-[13px] font-semibold text-primary active:bg-primary-soft"
                    >
                      Move
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {moving && <MoveSheet e={e} topic={topic} round={moving} open onClose={() => setMoving(null)} />}
    </div>
  );
}
