import { Fragment, useState } from 'react';
import { AppBar, Card, InfoBox, Screen, SectionTitle } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { useEngine, type EngineState } from '../data/engine';
import { roundOf, type Round } from '../domain/allocate';
import { dayOfWeek, formatDayMonthYear, formatMonth, formatShort } from '../domain/dates';
import { completedOn, phaseCompletion, type Gate } from '../domain/status';
import { monthOf, monthView, planMonths, planWeeks, weekOf, weekSummary, weekView, type ItemState, type WeekDay } from '../domain/today';
import type { Progress } from '../domain/types';
import { nextState, ROUND_LABEL, setItemState, shortName, STATE_WORD } from '../data/itemActions';
import { PaperDot, StateCircle } from '../components/Status';
import { navigate } from '../router';

type Tab = 'overview' | 'weekly' | 'monthly';
type PaperChoice = 1 | 2 | 'both';
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

export function PlanScreen({ tab }: { tab?: string }) {
  const e = useEngine();
  const active: Tab = tab === 'weekly' || tab === 'monthly' ? tab : 'overview';
  return (
    <>
      <AppBar title="Plan" back="today" action={{ icon: 'calendar', label: 'Mark a day off', onClick: () => navigate('plan/off') }} />
      <div role="tablist" aria-label="Plan views" className="sticky top-[calc(56px+env(safe-area-inset-top))] z-10 grid grid-cols-3 border-b border-line bg-white">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={t.key === active}
            onClick={() => navigate(`plan/${t.key}`, { replace: true })}
            className={`min-h-12 border-b-[3px] text-[16px] font-semibold ${t.key === active ? 'border-primary text-primary' : 'border-transparent text-muted'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Screen>
        {e && active === 'overview' && <Overview e={e} />}
        {e && active === 'weekly' && <Period key="week" e={e} mode="week" />}
        {e && active === 'monthly' && <Period key="month" e={e} mode="month" />}
      </Screen>
    </>
  );
}

// ---------- Overview ----------

function Overview({ e }: { e: EngineState }) {
  const phases = e.seed.meta.phases;
  const current = e.day.phase.id;
  const gates = e.gates.filter((g) => g.phaseId === current);
  return (
    <>
      <h2 className="text-[20px] font-bold text-ink">Study Plan Timeline</h2>
      <ol className="mt-3">
        {phases.map((p, i) => {
          const c = phaseCompletion(e.seed, p, e.progress);
          const pct = c.total ? Math.round((c.done / c.total) * 100) : 0;
          const past = e.today > p.end;
          const now = p.id === current && e.day.type !== 'before' && e.day.type !== 'after';
          const last = i === phases.length - 1;
          return (
            <li key={p.id} className={`relative flex gap-3 rounded-2xl px-2 py-2 ${now ? 'bg-primary-soft' : ''}`}>
              <div className="flex w-7 flex-col items-center">
                <span
                  className={`z-10 mt-1 grid h-7 w-7 place-items-center rounded-full ${
                    past ? 'bg-ok text-white' : now ? 'border-[3px] border-primary bg-white' : 'border-2 border-faint bg-white'
                  }`}
                >
                  {past ? <Icon name="check" size={16} strokeWidth={3} /> : now ? <span className="h-3 w-3 rounded-full bg-primary" /> : null}
                </span>
                {!last && <span className={`-mb-4 w-[3px] flex-1 ${past ? 'bg-ok' : 'bg-line'}`} />}
              </div>
              <div className="min-w-0 flex-1 pb-2">
                <p className="text-[17px] font-semibold text-ink">
                  Phase {p.id}: {p.name}
                </p>
                <p className={`text-[15px] ${now ? 'text-primary' : 'text-muted'}`}>
                  {formatDayMonthYear(p.start)} – {formatDayMonthYear(p.end)}
                </p>
                <p className="text-[14px] text-muted tabular">
                  {c.items} items · {p.planDays} plan days · {pct}% complete
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {e.status && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-ok-line bg-ok-bg px-4 py-3">
          <Icon name="calendar" size={26} className="text-ok" />
          <div>
            <p className="text-[17px] font-semibold text-ink">Buffer Days</p>
            <p className="text-[15px] text-ok tabular">
              {e.status.buffer} day{e.status.buffer === 1 ? '' : 's'} available · {Math.max(0, e.status.worst.remainingAllowance)} rest days expected
            </p>
          </div>
        </div>
      )}

      <SectionTitle>Key Checkpoints</SectionTitle>
      <Card className="divide-y divide-line">
        {gates.map((g) => (
          <div key={g.id} className="flex min-h-12 items-center gap-3 px-4 py-2">
            <Icon name="flag" size={18} fill="currentColor" className={GATE_COLOR[g.state]} />
            <span className="flex-1 text-[15px] font-semibold text-ink">{g.label}</span>
            <span className="text-[14px] text-ink tabular">{formatDayMonthYear(g.onTrackDate)}</span>
          </div>
        ))}
      </Card>
      <div className="mt-4">
        <InfoBox>If you miss a day, mark it off: dates move automatically and the buffer shows what is left.</InfoBox>
      </div>
    </>
  );
}

// ---------- Weekly ----------

function Period({ e, mode }: { e: EngineState; mode: 'week' | 'month' }) {
  const isWeek = mode === 'week';
  const unit = isWeek ? 'week' : 'month';
  const weeks = isWeek ? planWeeks(e.seed.meta.phases) : planMonths(e.seed.meta.phases);
  const current = isWeek ? weekOf(e.today) : monthOf(e.today);
  const [monday, setMonday] = useState(() => (weeks.includes(current) ? current : weeks[0]));
  const [paper, setPaper] = useState<PaperChoice>('both');
  const papers: (1 | 2)[] = paper === 'both' ? [2, 1] : [paper];
  const w = isWeek ? weekView(e.seed, monday, e.off, e.progress) : monthView(e.seed, monday, e.off, e.progress);
  const sum = weekSummary(w);
  const idx = weeks.indexOf(monday);
  const planned = papers.reduce((n, p) => n + w.plannedHours[p], 0);
  const done = papers.reduce((n, p) => n + w.doneHours[p], 0);
  const roundDay = w.days.find((d) => d.pours[1].length || d.pours[2].length);
  const round = roundOf((roundDay ?? w.days[0]).info.phase.id);
  const list = papers.flatMap((p) => sum.topics[p]);
  const isThisWeek = monday === current;

  const events: string[] = [];
  if (sum.studyDays) events.push(`${sum.studyDays} study day${sum.studyDays === 1 ? '' : 's'}`);
  if (sum.mocks) events.push(sum.mocks === 1 ? 'Mock' : `${sum.mocks} mocks`);
  if (sum.restDays) events.push(`${sum.restDays} rest day${sum.restDays === 1 ? '' : 's'}`);
  if (sum.clinics) events.push('Saturday clinic');
  if (sum.closeoutDays) events.push(`${sum.closeoutDays} close-out day${sum.closeoutDays === 1 ? '' : 's'}`);
  events.push(...sum.specialDays);
  if (sum.finalWeek) events.push('Final week');

  return (
    <>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Previous ${unit}`} disabled={idx <= 0} onClick={() => setMonday(weeks[idx - 1])} className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-white disabled:opacity-40">
          <Icon name="chevronLeft" />
        </button>
        <div className="flex h-12 flex-1 flex-col items-center justify-center rounded-xl border border-line bg-white">
          <span className="text-[17px] font-bold text-ink">
            {isWeek ? (
              <>
                Week {idx + 1} <span className="font-normal text-muted">of {weeks.length}</span>
              </>
            ) : (
              formatMonth(monday)
            )}
          </span>
          <span className="text-[12px] font-semibold text-primary">{isThisWeek ? `This ${unit}` : `Phase ${(roundDay ?? w.days[3]).info.phase.id}`}</span>
        </div>
        <button type="button" aria-label={`Next ${unit}`} disabled={idx >= weeks.length - 1} onClick={() => setMonday(weeks[idx + 1])} className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-white disabled:opacity-40">
          <Icon name="chevronRight" />
        </button>
      </div>

      <div role="radiogroup" aria-label="Paper" className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-line bg-white p-1">
        {(['both', 1, 2] as const).map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={paper === p}
            onClick={() => setPaper(p)}
            className={`min-h-11 rounded-lg text-[15px] font-semibold ${paper === p ? 'bg-primary text-white' : 'text-ink'}`}
          >
            {p === 'both' ? 'Both' : `Paper ${p === 1 ? 'I' : 'II'}`}
            <span className={`ml-1 text-[12px] font-normal ${paper === p ? 'text-white/80' : 'text-muted'}`}>
              ({p === 'both' ? sum.topics[1].length + sum.topics[2].length : sum.topics[p].length})
            </span>
          </button>
        ))}
      </div>

      {!isWeek && <MonthCalendar e={e} days={w.days} papers={papers} />}

      {events.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {events.map((ev) => (
            <span key={ev} className="rounded-full bg-white px-3 py-1 text-[13px] font-semibold text-ink ring-1 ring-line">
              {ev}
            </span>
          ))}
        </div>
      )}

      <SectionTitle>
        {round === 'learn' ? `Topics to learn this ${unit}` : `${round.toUpperCase()} revision this ${unit}`}
      </SectionTitle>
      {list.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-3 text-[15px] text-muted">
          {sum.finalWeek ? 'Final week: R3 of every topic, spread over the days before Confidence Day (see Today).' : `No topics for ${paper === 'both' ? 'either paper' : 'this paper'} this ${unit}.`}
        </p>
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {list.map((t, i) => {
              const heading = paper === 'both' && (i === 0 || list[i - 1].paper !== t.paper);
              const st = itemStateOf(e.progress.get(t.id), round);
              const isTopic = !t.id.startsWith('PS-');
              return (
                <Fragment key={t.id}>
                {heading && (
                  <li className="flex items-center gap-2 bg-page px-4 py-1.5 text-[13px] font-bold text-muted">
                    <PaperDot paper={t.paper} /> Paper {t.paper === 1 ? 'I' : 'II'} · {sum.topics[t.paper].length} topic{sum.topics[t.paper].length === 1 ? '' : 's'}
                  </li>
                )}
                <li className="flex items-center gap-2 py-2 pr-1 pl-4">
                  <button type="button" disabled={!isTopic} onClick={() => navigate(`topics/${t.id}`)} className="min-w-0 flex-1 py-1 text-left">
                    <span className={`block text-[16px] leading-snug font-semibold ${st === 'done' ? 'text-muted line-through decoration-1' : 'text-ink'}`}>{shortName(t.name)}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                      <span>{t.id}</span>
                      {t.fromEarlier && <span className="rounded bg-field px-1.5 font-semibold">from last {unit}</span>}
                      {t.continues && <span className="rounded bg-[#fff4e0] px-1.5 font-semibold text-mark-amber-ink">continues next {unit}</span>}
                    </span>
                  </button>
                  <span className="shrink-0 text-[14px] text-muted tabular">{round1(t.hours)} h</span>
                  <StateCircle
                    state={st}
                    label={`${t.name}: ${ROUND_LABEL[round]} ${STATE_WORD[st]}. Tap to change.`}
                    onClick={() => void setItemState(t, round, nextState(round, st), e.today)}
                  />
                </li>
                </Fragment>
              );
            })}
          </ul>
        </Card>
      )}

      {planned > 0 && (
        <div className="mt-3 rounded-2xl bg-info-bg px-4 py-3">
          <p className="flex items-start gap-2 text-[15px] text-ink">
            <Icon name="bulb" size={22} className="shrink-0 text-mark-amber" />
            Complete about {round1(planned)} hours of {paper === 'both' ? 'both papers' : `Paper ${paper === 1 ? 'I' : 'II'}`} this {unit} to stay on track.
          </p>
          <div className="mt-2 flex items-center gap-3">
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={planned} aria-valuenow={done}>
              <div className="h-full rounded-full bg-ok" style={{ width: `${Math.min(100, (done / planned) * 100)}%` }} />
            </div>
            <span className="text-[14px] font-semibold text-ink tabular">
              {round1(done)} / {round1(planned)} h
            </span>
          </div>
        </div>
      )}
    </>
  );
}

const round1 = (h: number) => Math.round(h * 10) / 10;

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type CellKind = 'study' | 'sunday' | 'off' | 'special' | 'mock' | 'outside' | 'final';

function cellKind(d: WeekDay): CellKind {
  const t = d.info.type;
  if (t === 'before' || t === 'after') return 'outside';
  if (t === 'off') return 'off';
  if (t === 'mock') return 'mock';
  if (t === 'sunday') return 'sunday';
  if (t === 'final') return 'final';
  if (d.info.dayKind && d.info.dayKind !== 'study') return 'special';
  return 'study';
}

const CELL_STYLE: Record<CellKind, string> = {
  study: 'bg-white text-ink',
  sunday: 'bg-field text-muted',
  off: 'bg-ok-bg text-ok',
  special: 'bg-[#f1e8fb] text-star',
  mock: 'bg-[#fff4e0] text-mark-amber-ink',
  outside: 'bg-transparent text-faint',
  final: 'bg-primary-soft text-primary',
};

const CELL_WORD: Record<CellKind, string> = {
  study: 'Study day',
  sunday: 'Sunday',
  off: 'Rest day',
  special: 'Clinic / special day',
  mock: 'Mock',
  outside: 'Outside the plan',
  final: 'Final week',
};

/** Month grid (Mon–Sun). Each study day shows a dot: green when all its planned topics for the chosen paper(s) are done. */
function MonthCalendar({ e, days, papers }: { e: EngineState; days: WeekDay[]; papers: (1 | 2)[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const lead = (dayOfWeek(days[0].date) + 6) % 7;
  const sel = days.find((d) => d.date === selected) ?? null;

  const doneState = (d: WeekDay): 'none' | 'open' | 'done' => {
    const pours = papers.flatMap((p) => d.pours[p]);
    if (!pours.length) return 'none';
    const round = roundOf(d.info.phase.id);
    return pours.every((p) => completedOn(e.progress.get(p.id), round)) ? 'done' : 'open';
  };

  return (
    <Card className="mt-3 px-2 pt-2 pb-3">
      <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-muted" aria-hidden="true">
        {DOW.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Month calendar">
        {Array.from({ length: lead }, (_, i) => (
          <span key={`lead${i}`} />
        ))}
        {days.map((d) => {
          const k = cellKind(d);
          const ds = doneState(d);
          const isToday = d.date === e.today;
          const isSel = d.date === selected;
          const dayNo = Number(d.date.slice(8));
          return (
            <button
              key={d.date}
              type="button"
              role="gridcell"
              aria-selected={isSel}
              aria-label={`${formatShort(d.date)}: ${CELL_WORD[k]}${d.info.planDay && k === 'study' ? `, plan day ${d.info.planDay}` : ''}${ds === 'done' ? ', all done' : ds === 'open' ? ', topics planned' : ''}`}
              onClick={() => setSelected(isSel ? null : d.date)}
              className={`relative flex h-11 flex-col items-center justify-center rounded-lg text-[15px] font-semibold tabular ${CELL_STYLE[k]} ${
                isSel ? 'ring-2 ring-primary' : isToday ? 'ring-2 ring-mark-none' : k === 'study' ? 'ring-1 ring-line' : ''
              }`}
            >
              {dayNo}
              {ds !== 'none' && (
                <span className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${ds === 'done' ? 'bg-ok' : 'bg-faint'}`} aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 px-1 text-[12px] text-muted">
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded ring-2 ring-mark-none" /> Today</span>
        <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-ok" /> Done</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-ok-bg" /> Rest</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-[#f1e8fb]" /> Clinic / special</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-[#fff4e0]" /> Mock</span>
        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-field" /> Sunday</span>
      </div>

      {sel && (
        <div className="mt-3 rounded-xl bg-page px-3 py-2.5">
          <p className="text-[15px] font-bold text-ink">
            {formatShort(sel.date)} · {sel.info.label}
          </p>
          {sel.info.specialName && <p className="text-[14px] text-star">{sel.info.specialName}</p>}
          {([2, 1] as const).map((p) =>
            sel.pours[p].length ? (
              <div key={p} className="mt-1.5">
                <p className="flex items-center gap-1.5 text-[12px] font-semibold text-muted">
                  <span className={`h-2 w-2 rounded-full ${p === 1 ? 'bg-paper1' : 'bg-paper2'}`} /> Paper {p === 1 ? 'I' : 'II'}
                </p>
                <ul>
                  {sel.pours[p].map((x) => {
                    const done = !!completedOn(e.progress.get(x.id), roundOf(sel.info.phase.id));
                    return (
                      <li key={x.id}>
                        <button
                          type="button"
                          onClick={() => !x.id.startsWith('PS-') && navigate(`topics/${x.id}`)}
                          className="flex min-h-9 w-full items-center gap-2 text-left text-[14px]"
                        >
                          <span className={`flex-1 ${done ? 'text-muted line-through' : 'text-ink'}`}>
                            {shortName(x.name)}
                            {x.continued && <span className="text-muted"> (cont.)</span>}
                          </span>
                          <span className="text-muted tabular">{round1(x.hours)} h</span>
                        </button>
                        {!done && !x.id.startsWith('PS-') && (
                          <button
                            type="button"
                            onClick={() => navigate(`topics/${x.id}/move`)}
                            className="-mt-1 mb-1 min-h-8 text-[13px] font-semibold text-primary"
                            aria-label={`Move ${x.name} to another date`}
                          >
                            Move to another date
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null,
          )}
          {!sel.pours[1].length && !sel.pours[2].length && <p className="mt-1 text-[14px] text-muted">No topics planned on this day.</p>}
        </div>
      )}
    </Card>
  );
}

function itemStateOf(p: Progress | undefined, round: Round): ItemState {
  if (completedOn(p, round)) return 'done';
  if (round === 'learn' && p?.learnState === 1) return 'progress';
  return 'todo';
}

// ---------- Checkpoints ----------

export const GATE_COLOR: Record<Gate['state'], string> = {
  done: 'text-ok',
  on_track: 'text-ok',
  in_buffer: 'text-mark-amber',
  late: 'text-mark-red',
  upcoming: 'text-paper2',
};
const GATE_WORD: Record<Gate['state'], string> = {
  done: 'Done',
  on_track: 'On track',
  in_buffer: 'Using buffer',
  late: 'Late',
  upcoming: 'Later phase',
};

export function GateTable({ gates }: { gates: Gate[] }) {
  return (
    <Card className="divide-y divide-line">
      {gates.map((g) => (
        <div key={g.id} className="px-4 py-3">
          <div className="flex items-center gap-2">
            <Icon name="flag" size={18} fill="currentColor" className={GATE_COLOR[g.state]} />
            <span className="flex-1 text-[16px] font-semibold text-ink">{g.label}</span>
            <span className={`text-[13px] font-bold ${GATE_COLOR[g.state]}`}>{GATE_WORD[g.state]}</span>
          </div>
          <dl className="mt-1 grid grid-cols-3 gap-2 pl-7 text-[13px]">
            <div>
              <dt className="text-muted">On track</dt>
              <dd className="font-semibold text-ink tabular">{formatShort(g.onTrackDate)}</dd>
            </div>
            <div>
              <dt className="text-muted">Latest</dt>
              <dd className="font-semibold text-ink tabular">{formatShort(g.latestDate)}</dd>
            </div>
            <div>
              <dt className="text-muted">Projected</dt>
              <dd className="font-semibold text-ink tabular">{g.done ? '✓' : g.projectedDate ? formatShort(g.projectedDate) : '—'}</dd>
            </div>
          </dl>
        </div>
      ))}
    </Card>
  );
}
