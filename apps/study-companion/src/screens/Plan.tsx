import { useState } from 'react';
import { AppBar, Card, InfoBox, Screen, SectionTitle } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { useEngine, type EngineState } from '../data/engine';
import { roundOf } from '../domain/allocate';
import { sundaysBetween, testDateForSunday } from '../domain/calendar';
import { addDays, formatDayMonthYear, formatRange, formatShort } from '../domain/dates';
import { completedOn, phaseCompletion, type Gate } from '../domain/status';
import { planWeeks, weekOf, weekView, weeklyTestNo, type WeekDay } from '../domain/today';
import { navigate } from '../router';

type Tab = 'overview' | 'weekly' | 'checkpoints';
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'checkpoints', label: 'Checkpoints' },
];

export function PlanScreen({ tab }: { tab?: string }) {
  const e = useEngine();
  const active: Tab = tab === 'weekly' || tab === 'checkpoints' ? tab : 'overview';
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
        {e && active === 'weekly' && <Weekly e={e} />}
        {e && active === 'checkpoints' && <Checkpoints e={e} />}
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

      <SectionTitle
        right={
          <button type="button" onClick={() => navigate('plan/checkpoints', { replace: true })} className="min-h-11 text-[14px] font-semibold text-primary">
            See all
          </button>
        }
      >
        Key Checkpoints
      </SectionTitle>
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

function Weekly({ e }: { e: EngineState }) {
  const weeks = planWeeks(e.seed.meta.phases);
  const [monday, setMonday] = useState(() => {
    const m = weekOf(e.today);
    return weeks.includes(m) ? m : weeks[0];
  });
  const [paper, setPaper] = useState<1 | 2>(2);
  const w = weekView(e.seed, monday, e.off, e.progress);
  const idx = weeks.indexOf(monday);
  const planned = w.plannedHours[paper];
  const done = w.doneHours[paper];

  return (
    <>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous week" disabled={idx <= 0} onClick={() => setMonday(weeks[idx - 1])} className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-white disabled:opacity-40">
          <Icon name="chevronLeft" />
        </button>
        <div className="flex h-12 flex-1 flex-col items-center justify-center rounded-xl border border-line bg-white">
          <span className="text-[16px] font-semibold text-ink tabular">{formatRange(monday, addDays(monday, 6))}</span>
          <span className="text-[12px] text-muted">Week {idx + 1} of {weeks.length}</span>
        </div>
        <button type="button" aria-label="Next week" disabled={idx >= weeks.length - 1} onClick={() => setMonday(weeks[idx + 1])} className="grid h-12 w-12 place-items-center rounded-xl border border-line bg-white disabled:opacity-40">
          <Icon name="chevronRight" />
        </button>
      </div>

      <div role="radiogroup" aria-label="Paper" className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-line bg-white p-1">
        {([1, 2] as const).map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={paper === p}
            onClick={() => setPaper(p)}
            className={`min-h-11 rounded-lg text-[16px] font-semibold ${paper === p ? 'bg-primary text-white' : 'text-ink'}`}
          >
            Paper {p === 1 ? 'I' : 'II'}
          </button>
        ))}
      </div>

      <Card className="mt-3 divide-y divide-line overflow-hidden">
        {w.days.map((d) => (
          <WeekRow key={d.date} d={d} paper={paper} e={e} />
        ))}
      </Card>

      {planned > 0 && (
        <div className="mt-3 rounded-2xl bg-info-bg px-4 py-3">
          <p className="flex items-start gap-2 text-[15px] text-ink">
            <Icon name="bulb" size={22} className="shrink-0 text-mark-amber" />
            Complete about {round1(planned)} hours of Paper {paper === 1 ? 'I' : 'II'} this week to stay on track.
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

function WeekRow({ d, paper, e }: { d: WeekDay; paper: 1 | 2; e: EngineState }) {
  const [dow, ...rest] = formatShort(d.date).split(' ');
  const isToday = d.date === e.today;
  const pours = d.pours[paper];
  const round = roundOf(d.info.phase.id);
  const allDone = pours.length > 0 && pours.every((p) => completedOn(e.progress.get(p.id), round));
  const highlight = d.info.testNo || d.info.type === 'mock';

  let body: React.ReactNode;
  if (d.info.type === 'before') body = <span className="text-muted">Plan starts {formatShort(d.info.phase.start)}</span>;
  else if (d.info.type === 'after') body = <span className="text-muted">Plan complete</span>;
  else if (d.info.type === 'off') body = <span className="font-semibold text-ok">Rest day{reasonOf(e, d.date)}</span>;
  else if (d.info.type === 'mock') body = <span className="flex items-center gap-1.5 font-semibold"><Icon name="trophy" size={18} className="text-mark-amber" /> Mock {(d.info.phase.mocks ?? []).indexOf(d.date) + 1}</span>;
  else if (d.info.type === 'sunday') body = d.info.testNo ? null : <span className="text-muted">Test day</span>;
  else if (d.info.type === 'final') body = <span>{d.info.label}</span>;
  else if (d.info.dayKind === 'clinic') body = <span className="font-semibold">Saturday clinic (RED topics)</span>;
  else if (d.info.dayKind === 'closeout') body = <span className="font-semibold">Close-out: RED, then AMBER{d.info.planDay === d.info.planDays ? ' · exit tests' : ''}</span>;
  else if (d.info.dayKind === 'special') body = <span className="font-semibold">{d.info.specialName}</span>;
  else if (d.info.type === 'buffer') body = <span className="text-muted">Buffer day</span>;
  else
    body = (
      <ul>
        {pours.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => p.id.startsWith('P') && navigate(`topics/${p.id}`)} className="text-left leading-snug">
              {shortName(p.name)}
              {p.continued && <span className="text-muted"> (cont.)</span>}
            </button>
          </li>
        ))}
      </ul>
    );

  return (
    <div className={`flex min-h-16 items-center gap-3 px-4 py-2.5 ${highlight ? 'bg-primary-soft' : ''} ${isToday ? 'border-l-4 border-primary' : ''}`}>
      <div className="w-12 shrink-0">
        <p className="text-[16px] font-bold text-ink">{dow}</p>
        <p className="text-[14px] text-ink">{rest.join(' ')}</p>
      </div>
      <div className="min-w-0 flex-1 text-[15px] text-ink">
        {d.info.testNo && (
          <p className="flex items-center gap-1.5 font-semibold">
            <Icon name="trophy" size={18} className="text-mark-amber" /> Weekly test {d.info.testNo}
          </p>
        )}
        {body}
      </div>
      {pours.length > 0 && (
        <span
          role="img"
          aria-label={allDone ? 'All done' : 'Not all done'}
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${allDone ? 'bg-ok text-white' : 'border-2 border-faint'}`}
        >
          {allDone && <Icon name="check" size={16} strokeWidth={3} />}
        </span>
      )}
    </div>
  );
}

function reasonOf(e: EngineState, date: string): string {
  const r = e.offDays.find((o) => o.date === date)?.reason;
  return r ? `: ${r}` : '';
}

function shortName(n: string): string {
  return n.split(/[:(]/)[0].trim();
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

function Checkpoints({ e }: { e: EngineState }) {
  const phases = e.seed.meta.phases.filter((p) => p.capacity);
  const all = sundaysBetween(e.seed.meta.phases[0].start, e.seed.meta.phases.at(-1)!.end);
  const mocks = e.seed.meta.phases.flatMap((p) => p.mocks ?? []);
  return (
    <>
      {phases.map((p) => (
        <section key={p.id}>
          <SectionTitle>
            Phase {p.id}: {p.name}
          </SectionTitle>
          <GateTable gates={e.gates.filter((g) => g.phaseId === p.id)} />
        </section>
      ))}

      <SectionTitle>Tests calendar</SectionTitle>
      <Card className="divide-y divide-line">
        {all.map((sun) => {
          const no = weeklyTestNo(e.seed.meta.phases, sun);
          const moved = testDateForSunday(sun, e.off);
          const mock = mocks.indexOf(sun);
          return (
            <div key={sun} className={`flex min-h-12 items-center gap-3 px-4 py-2 text-[15px] ${mock >= 0 ? 'bg-primary-soft font-semibold' : ''} ${sun < e.today ? 'text-muted' : 'text-ink'}`}>
              <Icon name="trophy" size={18} className={mock >= 0 ? 'text-mark-amber' : 'text-faint'} />
              <span className="w-20 tabular">{formatShort(sun).slice(4)}</span>
              <span className="flex-1">{mock >= 0 ? `Mock ${mock + 1}` : `Weekly test ${no}`}</span>
              {moved !== sun && <span className="text-[13px] text-mark-amber-ink">moved to {formatShort(moved)}</span>}
            </div>
          );
        })}
      </Card>
    </>
  );
}
