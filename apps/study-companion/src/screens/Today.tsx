import { useEffect, useState } from 'react';
import { AppBar, Card, InfoBox, Screen, SectionTitle, TopLink } from '../components/Chrome';
import { Icon, type IconName } from '../components/Icon';
import { PaperDot, StateCircle } from '../components/Status';
import { toast } from '../components/Toast';
import { lastUndo, markOff, onUndoChange, undoLast, unmarkOff } from '../data/actions';
import { useEngine, type EngineState } from '../data/engine';
import { type Round } from '../domain/allocate';
import { formatLong, formatShort } from '../domain/dates';
import { phaseStatus } from '../domain/status';
import {
  clinicTopics,
  finalWeekList,
  todayList,
  weakTopicsForCloseout,
  type TodayItem,
} from '../domain/today';
import type { Progress } from '../domain/types';
import { DEFAULT_FILTER } from '../domain/topicList';
import { navigate } from '../router';
import { useHideCompleted } from '../data/hooks';
import { PROFILE } from '../profile';
import { nextState, ROUND_LABEL, setItemState, shortName, STATE_WORD } from '../data/itemActions';



function ItemRow({ row, round, today, progress }: { row: TodayItem; round: Round; today: string; progress?: Progress }) {
  const it = row.item;
  const isTopic = it.kind === 'topic';
  return (
    <li className="flex items-center gap-2 py-2 pr-1 pl-3">
      <PaperDot paper={it.paper} />
      <button
        type="button"
        disabled={!isTopic}
        onClick={() => navigate(`topics/${it.id}`)}
        className="min-w-0 flex-1 py-1 pl-1 text-left disabled:cursor-default"
      >
        <span className={`block text-[16px] leading-snug font-semibold ${row.state === 'done' ? 'text-muted line-through decoration-1' : 'text-ink'}`}>
          {shortName(it.name)}
        </span>
        <span className="block text-[13px] text-muted">
          {it.id} · {it.subject}
          {isTopic && round === 'learn' && (
            <>
              {' · '}
              <span className={progress?.flowDone ? 'text-ok' : ''}>Flowchart{progress?.flowDone ? ' ✓' : ''}</span>
              {' · '}
              <span className={progress?.voiceDone ? 'text-ok' : ''}>Voice{progress?.voiceDone ? ' ✓' : ''}</span>
            </>
          )}
        </span>
      </button>
      <StateCircle
        state={row.state}
        label={`${it.name}: ${ROUND_LABEL[round]} ${STATE_WORD[row.state]}. Tap to change.`}
        onClick={() => void setItemState(it, round, nextState(round, row.state), today)}
      />
    </li>
  );
}

function ItemList({ rows, round, today, progress }: { rows: TodayItem[]; round: Round; today: string; progress: Map<string, Progress> }) {
  if (!rows.length) return null;
  return (
    <Card>
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <ItemRow key={r.item.id} row={r} round={round} today={today} progress={progress.get(r.item.id)} />
        ))}
      </ul>
    </Card>
  );
}

function DayCard({ icon, title, children, tone = 'info' }: { icon: IconName; title: string; children?: React.ReactNode; tone?: 'info' | 'ok' | 'warn' }) {
  const bg = tone === 'ok' ? 'bg-ok-bg' : tone === 'warn' ? 'bg-[#fff4e0]' : 'bg-info-bg';
  return (
    <div className={`mt-3 flex items-start gap-3 rounded-2xl px-4 py-3 ${bg}`}>
      <Icon name={icon} size={24} className="mt-0.5 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-[17px] font-semibold text-ink">{title}</p>
        {children && <div className="text-[15px] text-ink">{children}</div>}
      </div>
    </div>
  );
}

function UndoButton() {
  const [, setN] = useState(0);
  useEffect(() => onUndoChange(() => setN((n) => n + 1)), []);
  const u = lastUndo();
  if (!u) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        const label = await undoLast();
        if (label) toast(`Undone: ${shortName(label)}`);
      }}
      className="mx-auto mt-3 flex min-h-11 items-center gap-1.5 px-3 text-[15px] font-semibold text-muted"
    >
      <Icon name="undo" size={18} /> Undo last action
    </button>
  );
}

export function TodayScreen() {
  const e = useEngine();
  return (
    <>
      <AppBar title="Study Companion" action={{ icon: 'gear', label: 'Settings', onClick: () => navigate('settings') }} />
      <Screen>{e ? <TodayBody e={e} /> : null}</Screen>
    </>
  );
}

function TodayBody({ e }: { e: EngineState }) {
  const [hide] = useHideCompleted();
  const { seed, day, status, today, progress, off } = e;
  const phase = day.phase;

  const offNow = async () => {
    await markOff(today, '');
    const next = new Set(off);
    next.add(today);
    const s = phaseStatus(seed, phase, progress, next, today);
    toast(`Rest day. Buffer left: ${s ? s.buffer : 0} days.`, { undo: true });
  };

  // Lists per paper (Paper II first, as in the spec).
  const showStudy = day.type === 'study' || day.type === 'buffer' || day.type === 'before';
  const lists = phase.capacity ? ([2, 1] as const).map((p) => todayList(seed, phase, p, progress, today < phase.start ? phase.start : today, off)) : [];
  const round = lists[0]?.round ?? 'r3';
  const rollover = lists.flatMap((l) => l.rollover);
  const special = day.dayKind && day.dayKind !== 'study';
  const studyRows = showStudy && !special ? lists.flatMap((l) => l.items) : [];
  const finalRows = day.type === 'final' && day.planDay !== day.planDays ? [2, 1].flatMap((p) => finalWeekList(seed, phase, p as 1 | 2, progress, today)) : [];

  const firstOpen = [...rollover, ...studyRows, ...finalRows].find((r) => r.state !== 'done' && r.item.kind === 'topic');
  const visible = (rows: typeof studyRows) => (hide ? rows.filter((r) => r.state !== 'done') : rows);
  const hiddenToday = hide ? [...rollover, ...studyRows, ...finalRows].filter((r) => r.state === 'done').length : 0;
  const name = (id: string) => seed.topics.find((t) => t.id === id)?.name ?? id;

  return (
    <>
      <section aria-label="Profile" className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-navy to-primary px-4 py-4 text-white shadow-[0_2px_8px_rgba(16,40,80,0.18)]">
        <img
          src={PROFILE.photo}
          alt={PROFILE.name}
          width={72}
          height={72}
          className="h-[72px] w-[72px] shrink-0 rounded-full border-[3px] border-white/90 object-cover"
        />
        <div className="min-w-0">
          <p className="text-[13px] text-white/80">{greeting()}</p>
          <p className="text-[21px] leading-tight font-bold">{PROFILE.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[14px] font-semibold text-white/90">
            <Icon name="flag" size={15} fill="currentColor" /> Goal: {PROFILE.goal}
          </p>
        </div>
      </section>

      <p className="mt-4 flex items-center gap-2 text-[19px] font-semibold text-ink">
        <Icon name="calendar" size={22} className="text-primary" />
        {formatLong(today)}
      </p>
      <div className="mt-3 rounded-2xl bg-info-bg px-4 py-3">
        <p className="text-[17px] font-semibold text-ink">{seed.meta.title.replace(/ plan$/i, '')}</p>
        <p className="text-[15px] text-ink">
          Phase {phase.id} · {phase.name} · <span className="font-semibold">{day.label}</span>
        </p>
      </div>

      {/* Special days */}
      {day.type === 'before' && <DayCard icon="calendar" title={`Plan starts ${formatShort(phase.start)}`}>Here is what Day 1 holds.</DayCard>}
      {day.type === 'off' && (
        <DayCard icon="calendarX" title={`Rest day. Buffer left: ${status?.buffer ?? 0} days.`} tone="ok">
          <button type="button" onClick={() => void unmarkOff(today).then(() => toast('Rest day removed', { undo: true }))} className="mt-1 min-h-11 font-semibold text-primary">
            I'm studying after all
          </button>
        </DayCard>
      )}
      {day.type === 'buffer' && <DayCard icon="clock" title="Buffer day">The planned days of this phase are used up. Finish what is left below.</DayCard>}
      {day.type === 'mock' && (
        <DayCard icon="trophy" title={`Mock ${(phase.mocks ?? []).indexOf(today) + 1} today`}>Full-length, timed, both papers.</DayCard>
      )}
      {day.dayKind === 'clinic' && day.planDay && (
        <DayCard icon="clipboard" title="Saturday clinic">
          {clinicTopics(seed, phase, day.planDay, progress).length} RED topic(s) from this block.
          <button type="button" onClick={() => navigate(`clinic/${today}`)} className="mt-1 block min-h-11 font-semibold text-primary">
            Open the 5-step clinic
          </button>
        </DayCard>
      )}
      {day.dayKind === 'closeout' && (
        <CloseoutCard e={e} title={day.planDay === day.planDays ? 'Close-out: last day of Revision 1' : 'Close-out day'} name={name} />
      )}
      {day.dayKind === 'special' && day.specialName && (
        day.specialName.toLowerCase().includes('repair') ? (
          <CloseoutCard e={e} title="Repair day" name={name} />
        ) : (
          <DayCard icon="clipboard" title={day.specialName}>Go through the mock: note every wrong or guessed question and mark those topics AMBER or RED.</DayCard>
        )
      )}
      {day.type === 'final' && day.planDay === day.planDays && (
        <DayCard icon="star" title="Confidence Day" tone="ok">
          Light skim of your flowcharts and STAR topics only. Pack the admit card and ID, sleep early. You are ready.
        </DayCard>
      )}

      {rollover.length > 0 && (
        <>
          <SectionTitle>Carry-over from Phase 1</SectionTitle>
          <ItemList rows={visible(rollover).slice(0, 5)} round="learn" today={today} progress={progress} />
          {rollover.length > 5 && (
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('sc-topic-filter', JSON.stringify({ ...DEFAULT_FILTER, status: ['notLearned'] }));
                navigate('topics');
              }}
              className="mt-1 min-h-11 text-[15px] font-semibold text-primary"
            >
              +{rollover.length - 5} more not learned
            </button>
          )}
        </>
      )}

      {(studyRows.length > 0 || finalRows.length > 0 || day.type === 'sunday' || day.type === 'off' || day.type === 'mock') && (
        <SectionTitle right={<TopLink to="plan/weekly">View Plan</TopLink>}>
          {day.type === 'final' ? 'Final week: R3' : round === 'learn' ? "Today's Study Plan" : `Today's ${ROUND_LABEL[round]} revision`}
        </SectionTitle>
      )}
      {studyRows.length > 0 && <ItemList rows={visible(studyRows)} round={round} today={today} progress={progress} />}
      {finalRows.length > 0 && <ItemList rows={visible(finalRows)} round="r3" today={today} progress={progress} />}
      {hiddenToday > 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-[14px] text-ok">
          <Icon name="check" size={16} strokeWidth={3} /> {hiddenToday} completed today (hidden)
        </p>
      )}
      {(day.type === 'sunday' || day.type === 'off' || day.type === 'mock') && studyRows.length === 0 && (
        <p className="rounded-2xl bg-white px-4 py-3 text-[15px] text-muted">No study list today. Your next topics are waiting on the next study day.</p>
      )}
      {day.type === 'after' && <InfoBox icon="star">The plan is complete. All the best for the exam.</InfoBox>}


      {firstOpen && (
        <button
          type="button"
          onClick={() => navigate(`topics/${firstOpen.item.id}`)}
          className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-primary text-[17px] font-semibold text-white active:bg-navy"
        >
          Start Studying <Icon name="play" size={16} fill="currentColor" />
        </button>
      )}
      <div className="mt-3 grid grid-cols-1 gap-2">
        {day.type !== 'off' ? (
          <button type="button" onClick={() => void offNow()} className="min-h-12 rounded-xl border-2 border-mark-red bg-white text-[15px] font-semibold text-mark-red active:bg-[#fdeaea]">
            Mark today off
          </button>
        ) : (
          <button type="button" onClick={() => navigate('plan/off')} className="min-h-12 rounded-xl border-2 border-line bg-white text-[15px] font-semibold text-ink">
            Rest days…
          </button>
        )}
      </div>
      <UndoButton />
    </>
  );
}

function CloseoutCard({ e, title, name }: { e: EngineState; title: string; name: (id: string) => string }) {
  const { red, amber } = weakTopicsForCloseout(e.seed, e.progress);
  return (
    <DayCard icon="clipboard" title={title} tone="warn">
      {red.length + amber.length === 0 ? (
        <p>No RED or AMBER topics. Use the day for a full-length practice paper.</p>
      ) : (
        <ul className="mt-1 space-y-1">
          {[...red.map((id) => ['RED', id] as const), ...amber.map((id) => ['AMBER', id] as const)].slice(0, 12).map(([m, id]) => (
            <li key={id}>
              <button type="button" onClick={() => navigate(`topics/${id}`)} className="text-left">
                <span className={`mr-2 text-[12px] font-bold ${m === 'RED' ? 'text-mark-red' : 'text-mark-amber-ink'}`}>{m}</span>
                {shortName(name(id))}
              </button>
            </li>
          ))}
        </ul>
      )}
    </DayCard>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
