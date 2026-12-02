import { useLiveQuery } from 'dexie-react-hooks';
import { lazy, Suspense } from 'react';
import { AppBar, Card, EmptyState, Screen, SectionTitle } from '../components/Chrome';
import { Icon, type IconName } from '../components/Icon';
import { StatusCard } from '../components/Status';
import { MARK_BG } from '../components/TopicBits';
import { db } from '../data/db';
import { useEngine, type EngineState } from '../data/engine';
import {
  activeDates,
  groupBars,
  hoursSummary,
  markCounts,
  offDaysUsed,
  planVsActual,
  studyStreak,
  weakTopics,
  type GroupBar,
} from '../domain/progressStats';
import type { Mark } from '../domain/types';
import { navigate } from '../router';

const PlanChart = lazy(() => import('./PlanChart'));

type Tab = 'overview' | 'topic' | 'paper';
const TABS: { key: Tab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'topic', label: 'By Topic' },
  { key: 'paper', label: 'By Paper' },
];

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const r1 = (h: number) => Math.round(h * 10) / 10;

export function ProgressScreen({ tab }: { tab?: string }) {
  const e = useEngine();
  const habits = useLiveQuery(() => db.habits.toArray(), []);
  const tests = useLiveQuery(() => db.tests.toArray(), []);
  const active: Tab = tab === 'topic' || tab === 'paper' ? tab : 'overview';
  return (
    <>
      <AppBar title="Progress" back="today" />
      <div role="tablist" aria-label="Progress views" className="sticky top-[calc(56px+env(safe-area-inset-top))] z-10 grid grid-cols-3 border-b border-line bg-white">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={t.key === active}
            onClick={() => navigate(`progress/${t.key}`, { replace: true })}
            className={`min-h-12 border-b-[3px] text-[16px] font-semibold ${t.key === active ? 'border-primary text-primary' : 'border-transparent text-muted'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Screen>
        {e && habits && tests && (
          <ProgressBody e={e} tab={active} habits={habits} tests={tests} />
        )}
      </Screen>
    </>
  );
}

function ProgressBody({
  e,
  tab,
  habits,
  tests,
}: {
  e: EngineState;
  tab: Tab;
  habits: { date: string; key: string; done: boolean }[];
  tests: { type: string; correct: number; wrong: number; questions: number }[];
}) {
  const caTicks = habits.filter((h) => h.key === 'CA' && h.done).length;
  const hours = hoursSummary(e.seed, e.progress, caTicks);
  if (tab === 'paper') return <ByPaper e={e} hours={hours} />;
  if (tab === 'topic') return <ByTopic e={e} />;

  const streak = studyStreak(
    activeDates(e.progress.values(), habits.filter((h) => h.done).map((h) => h.date)),
    e.today,
    e.off,
    e.seed.meta.phases[0].start,
  );
  const scored = tests.filter((t) => t.questions > 0);
  const avg = scored.length ? Math.round(scored.reduce((s, t) => s + t.correct / t.questions, 0) / scored.length * 100) : null;
  const mocksDone = tests.filter((t) => t.type === 'mock').length;
  const mockTotal = e.seed.meta.phases.flatMap((p) => p.mocks ?? []).length;
  const points = planVsActual(e.seed, e.progress, e.off, e.today);
  const marks = markCounts(e.seed, e.progress);
  const weak = weakTopics(e.seed, e.progress);
  const off = offDaysUsed(e.seed, e.off).find((o) => o.phaseId === e.day.phase.id);
  const lastActual = [...points].reverse().find((p) => p.actual !== null);
  const gap = lastActual ? r1((lastActual.actual ?? 0) - lastActual.planned) : 0;

  return (
    <>
      <div className="flex flex-col items-center">
        <Ring value={pct(hours.overall.done, hours.overall.total)} size={168} stroke={14} color="var(--color-ok)" />
        <p className="mt-2 text-[19px] font-bold text-ink">Overall Progress</p>
        <p className="text-[15px] text-muted tabular">
          {r1(hours.overall.done)} of {hours.overall.total} h · {hours.topicsLearned} / {hours.topicsTotal} topics learned
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Tile icon="clock" iconClass="text-primary" value={`${r1(hours.overall.done)}h`} label="Study Hours" />
        <Tile icon="trophy" iconClass="text-mark-amber" value={avg === null ? '—' : `${avg}%`} label="Avg Score" />
        <Tile icon="flame" iconClass="text-paper2" value={`${streak} day${streak === 1 ? '' : 's'}`} label="Streak" />
        <Tile icon="calendar" iconClass="text-primary" value={`${mocksDone} / ${mockTotal}`} label="Mocks" />
      </div>

      <SectionTitle>Subject Wise Progress</SectionTitle>
      <Card className="space-y-3 px-4 py-3">
        <PaperBar label="Paper I" color="bg-paper1" dot="bg-paper1" done={hours.paper1.done} total={hours.paper1.total} />
        <PaperBar label="Paper II" color="bg-paper2" dot="bg-paper2" done={hours.paper2.done} total={hours.paper2.total} />
      </Card>

      {e.status && (
        <div className="mt-3">
          <StatusCard kind={e.status.status} margin={e.status.margin} buffer={e.status.buffer} onClick={() => navigate('status')} />
        </div>
      )}

      <SectionTitle>Plan vs actual (hours)</SectionTitle>
      <Card className="px-2 pt-3 pb-2">
        <Suspense fallback={<div className="h-[220px]" />}>
          <PlanChart points={points} today={e.today} />
        </Suspense>
        <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1 text-[13px] text-muted">
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="inline-block h-0 w-5 border-t-[3px] border-dashed border-[#9aa6b6]" /> Planned</span>
            <span className="flex items-center gap-1.5"><span className="inline-block h-0 w-5 border-t-[3px] border-paper1" /> Learned</span>
          </span>
          {lastActual && (
            <span className={`font-semibold tabular ${gap < 0 ? 'text-mark-red' : 'text-ok'}`}>
              {gap >= 0 ? '+' : '−'}
              {Math.abs(gap)} h vs plan
            </span>
          )}
        </div>
      </Card>

      <SectionTitle>Marks</SectionTitle>
      <MarkBars marks={marks} />

      <SectionTitle>Consistency</SectionTitle>
      <Card className="divide-y divide-line">
        <Row label="Study days in a row" value={`${streak}`} />
        {off && <Row label={`Rest days used (Phase ${off.phaseId})`} value={`${off.used} of ${off.allowance}`} warn={off.used > off.allowance} />}
      </Card>

      <SectionTitle>Weak topics</SectionTitle>
      {weak.length === 0 ? (
        <EmptyState title="No weak topics" body="Topics you mark RED or AMBER appear here, RED first." />
      ) : (
        <Card className="divide-y divide-line">
          {weak.slice(0, 10).map((w) => (
            <button key={w.id} type="button" onClick={() => navigate(`topics/${w.id}`)} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left">
              <span className={`text-[12px] font-bold ${w.mark === 'red' ? 'text-mark-red' : 'text-mark-amber-ink'}`}>{w.mark.toUpperCase()}</span>
              <span className="flex-1 text-[15px] text-ink">{e.seed.topics.find((t) => t.id === w.id)?.name}</span>
              <Icon name="chevronRight" size={18} className="text-muted" />
            </button>
          ))}
        </Card>
      )}
    </>
  );
}

function ByPaper({ e, hours }: { e: EngineState; hours: ReturnType<typeof hoursSummary> }) {
  const bars = groupBars(e.seed, e.progress, 'group');
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {([
          ['Paper I', hours.paper1, 'var(--color-paper1)'],
          ['Paper II', hours.paper2, 'var(--color-paper2)'],
        ] as const).map(([label, h, color]) => (
          <Card key={label} className="flex flex-col items-center px-2 py-4">
            <Ring value={pct(h.done, h.total)} size={116} stroke={12} color={color} />
            <p className="mt-2 text-[16px] font-bold text-ink">{label}</p>
            <p className="text-[13px] text-muted tabular">
              {r1(h.done)} / {h.total} h
            </p>
          </Card>
        ))}
      </div>
      <p className="mt-2 text-[13px] text-muted">Paper I includes 16 h of current affairs, credited per daily tick.</p>
      {([2, 1] as const).map((paper) => (
        <section key={paper}>
          <SectionTitle>{paper === 2 ? 'Paper II by part' : 'Paper I by group'}</SectionTitle>
          <GroupList bars={bars.filter((b) => b.paper === paper)} />
        </section>
      ))}
    </>
  );
}

function ByTopic({ e }: { e: EngineState }) {
  const bars = groupBars(e.seed, e.progress, 'subject');
  return (
    <>
      <p className="text-[15px] text-muted">Hours learned per subject. The coloured strip shows the marks of its topics.</p>
      {([2, 1] as const).map((paper) => (
        <section key={paper}>
          <SectionTitle>Paper {paper === 1 ? 'I' : 'II'}</SectionTitle>
          <GroupList bars={bars.filter((b) => b.paper === paper)} />
        </section>
      ))}
    </>
  );
}

function GroupList({ bars }: { bars: GroupBar[] }) {
  return (
    <Card className="divide-y divide-line">
      {bars.map((b) => (
        <div key={b.group} className="px-4 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[15px] font-semibold text-ink">{b.group}</span>
            <span className="shrink-0 text-[13px] text-muted tabular">
              {b.learned}/{b.topics} topics · {pct(b.hoursLearned, b.hoursTotal)}%
            </span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-field" role="progressbar" aria-label={`${b.group} hours learned`} aria-valuenow={pct(b.hoursLearned, b.hoursTotal)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`h-full rounded-full ${b.paper === 1 ? 'bg-paper1' : 'bg-paper2'}`} style={{ width: `${pct(b.hoursLearned, b.hoursTotal)}%` }} />
          </div>
          <div className="mt-1 flex h-1.5 overflow-hidden rounded-full" aria-label={`Marks: ${b.marks.green} green, ${b.marks.amber} amber, ${b.marks.red} red, ${b.marks.none} not marked`} role="img">
            {(['green', 'amber', 'red', 'none'] as Mark[]).map((m) =>
              b.marks[m] ? <span key={m} className={m === 'none' ? 'bg-line' : MARK_BG[m]} style={{ flex: b.marks[m] }} /> : null,
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}

function MarkBars({ marks }: { marks: Record<Mark, number> }) {
  const rows: [Mark, string][] = [
    ['green', 'GREEN'],
    ['amber', 'AMBER'],
    ['red', 'RED'],
    ['none', 'Learned, not marked'],
  ];
  const max = Math.max(1, ...rows.map(([m]) => marks[m]));
  return (
    <Card className="space-y-2.5 px-4 py-3">
      {rows.map(([m, label]) => (
        <div key={m} className="flex items-center gap-3">
          <span className="w-36 shrink-0 text-[14px] font-semibold text-ink">{label}</span>
          <div className="h-5 flex-1">
            <div className={`h-full rounded ${m === 'none' ? 'bg-faint' : MARK_BG[m]}`} style={{ width: `${(marks[m] / max) * 100}%`, minWidth: marks[m] ? 6 : 0 }} />
          </div>
          <span className="w-6 text-right text-[14px] font-semibold text-ink tabular">{marks[m]}</span>
        </div>
      ))}
    </Card>
  );
}

function PaperBar({ label, color, dot, done, total }: { label: string; color: string; dot: string; done: number; total: number }) {
  const v = pct(done, total);
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
          <span className={`h-2.5 w-2.5 rounded-full ${dot}`} /> {label}
        </span>
        <span className="text-[17px] font-bold text-ink tabular">{v}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-field" role="progressbar" aria-label={`${label} hours learned`} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full ${color}`} style={{ width: `${v}%` }} />
      </div>
      <p className="mt-0.5 text-[12px] text-muted tabular">
        {r1(done)} of {total} h
      </p>
    </div>
  );
}

function Tile({ icon, iconClass, value, label }: { icon: IconName; iconClass: string; value: string; label: string }) {
  return (
    <Card className="flex flex-col items-center px-2 py-3">
      <Icon name={icon} size={26} className={iconClass} />
      <span className="mt-1 text-[20px] font-bold text-ink tabular">{value}</span>
      <span className="text-[13px] text-muted">{label}</span>
    </Card>
  );
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex min-h-12 items-center justify-between px-4 text-[15px]">
      <span className="text-ink">{label}</span>
      <span className={`font-semibold tabular ${warn ? 'text-mark-red' : 'text-ink'}`}>{value}</span>
    </div>
  );
}

function Ring({ value, size, stroke, color }: { value: number; size: number; stroke: number; color: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value}% complete`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e9ef" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(value / 100) * c} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * 0.22} fontWeight={800} fill="#17233a">
        {value}%
      </text>
    </svg>
  );
}
