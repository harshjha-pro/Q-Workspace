import { AppBar, Card, InfoBox, Screen, SectionTitle } from '../components/Chrome';
import { Icon, type IconName } from '../components/Icon';
import { STATUS_UI, StatusBadge, StatusCard, statusTitle } from '../components/Status';
import { useEngine } from '../data/engine';
import { formatShort } from '../domain/dates';
import { completedOn, type PaperStatus, type StatusKind } from '../domain/status';
import { DEFAULT_FILTER } from '../domain/topicList';
import { navigate } from '../router';
import { GateTable } from './Plan';

const ORDER: StatusKind[] = ['AHEAD', 'ON_TRACK', 'BEHIND', 'AT_RISK'];
const MEANING: Record<StatusKind, string> = {
  AHEAD: 'You are completing more than planned (margin +1 or more).',
  ON_TRACK: 'Exactly on plan; the rest days still expected are covered by buffer.',
  BEHIND: 'Behind by a day or two. Use buffer days or the catch-up plan.',
  AT_RISK: 'The phase cannot finish by its end date at this pace. Follow the catch-up plan.',
};

export function StatusScreen() {
  const e = useEngine();
  const s = e?.status;
  return (
    <>
      <AppBar title="Status Explanation" back="today" />
      <Screen>
        {e && !s && <InfoBox>No pace tracking in this phase: the final week is a fixed checklist.</InfoBox>}
        {e && s && (
          <>
            <StatusCard kind={s.status} margin={s.margin} buffer={s.buffer} />
            <p className="mt-3 text-[16px] leading-relaxed text-ink">
              At your current pace, Phase {s.phase.id} finishes on <b>{formatShort(s.worst.projectedFinish)}</b>. The latest safe finish is{' '}
              <b>{formatShort(s.worst.latestFinish)}</b>, leaving {Math.max(0, s.worst.slack)} buffer day{s.worst.slack === 1 ? '' : 's'}. You can still expect{' '}
              {Math.max(0, s.worst.remainingAllowance)} rest day{s.worst.remainingAllowance === 1 ? '' : 's'}, so the margin is {s.margin > 0 ? `+${s.margin}` : s.margin < 0 ? `−${-s.margin}` : '0'}.
            </p>
            {(s.status === 'BEHIND' || s.status === 'AT_RISK') && (
              <button type="button" onClick={() => navigate('status/catchup')} className="mt-3 min-h-12 w-full rounded-xl bg-primary text-[16px] font-semibold text-white">
                See the catch-up plan
              </button>
            )}

            <SectionTitle>By paper</SectionTitle>
            <Card className="overflow-x-auto">
              <table className="w-full text-[14px] tabular">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="px-3 py-2 font-semibold" scope="col"></th>
                    <th className="px-2 py-2 font-semibold" scope="col">Paper II</th>
                    <th className="px-2 py-2 font-semibold" scope="col">Paper I</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <Row label="Topics left" f={(p) => String(p.items.filter((it) => !completedOn(e.progress.get(it.id), s.round)).length)} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Study days needed" f={(p) => String(Math.round(p.neededDays * 10) / 10)} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Projected finish" f={(p) => formatShort(p.projectedFinish)} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Latest finish" f={(p) => formatShort(p.latestFinish)} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Slack (study days)" f={(p) => String(p.slack)} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Rest days used" f={(p) => `${p.offDaysUsed} of ${s.phase.offDayAllowance}`} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Margin" f={(p) => `${p.margin > 0 ? '+' : ''}${p.margin}`} a={s.papers[2]} b={s.papers[1]} />
                  <Row label="Status" f={(p) => statusTitle(p.status, p.margin)} a={s.papers[2]} b={s.papers[1]} />
                </tbody>
              </table>
            </Card>
            <p className="mt-2 text-[13px] text-muted">
              Status is judged at the start of each day: topics you finish today count from tomorrow, and a topic marked In progress counts for the part the plan scheduled before today.
            </p>

            <SectionTitle>Other Statuses</SectionTitle>
            <Card className="divide-y divide-line">
              {ORDER.filter((k) => k !== s.status).map((k) => (
                <div key={k} className="flex items-start gap-3 px-4 py-3">
                  <StatusBadge kind={k} size={36} />
                  <div>
                    <p className={`text-[17px] font-bold ${STATUS_UI[k].text}`}>{STATUS_UI[k].title}</p>
                    <p className="text-[15px] text-ink">{MEANING[k]}</p>
                  </div>
                </div>
              ))}
            </Card>

            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-info-bg px-4 py-3">
              <Icon name="bulb" size={26} className="shrink-0 text-mark-amber" />
              <div>
                <p className="text-[17px] font-semibold text-ink">Buffer Days</p>
                <p className="text-[15px] text-ink">
                  You have {s.buffer} buffer day{s.buffer === 1 ? '' : 's'} to recover if needed. A rest day you mark uses one buffer day and one expected rest day, so it never makes you late on its own.
                </p>
              </div>
            </div>

            <SectionTitle>Checkpoints this phase</SectionTitle>
            <GateTable gates={e.gates.filter((g) => g.phaseId === s.phase.id)} />
          </>
        )}
      </Screen>
    </>
  );
}

function Row({ label, f, a, b }: { label: string; f: (p: PaperStatus) => string; a: PaperStatus; b: PaperStatus }) {
  return (
    <tr>
      <th scope="row" className="px-3 py-2 text-left font-normal text-muted">
        {label}
      </th>
      <td className="px-2 py-2 font-semibold text-ink">{f(a)}</td>
      <td className="px-2 py-2 font-semibold text-ink">{f(b)}</td>
    </tr>
  );
}

/** Triage sheet (spec 5.9), in the order of the study document. The user chooses; nothing changes silently. */
export function CatchUpScreen() {
  const e = useEngine();
  const s = e?.status;
  const red = s?.status === 'AT_RISK';
  const steps = [
    'Drop the practice sets first.',
    'Shorten flowcharts on easy topics.',
    'Spend about a fifth less time on Paper I.',
    `Use your remaining buffer days (${s?.buffer ?? 0} left).`,
    'Never drop daily current affairs or accounts topics.',
  ];
  const actions: { icon: IconName; label: string; go: () => void }[] = [
    { icon: 'calendar', label: 'Reschedule Plan', go: () => navigate('settings') },
    {
      icon: 'book',
      label: 'View Weak Topics',
      go: () => {
        sessionStorage.setItem('sc-topic-filter', JSON.stringify({ ...DEFAULT_FILTER, marks: ['red', 'amber'], sort: 'mark' }));
        navigate('topics');
      },
    },
    { icon: 'chart', label: 'Check Progress', go: () => navigate('progress') },
  ];
  return (
    <>
      <AppBar title="Catch-up Plan" back="status" />
      <Screen>
        <div className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${red ? 'bg-[#fdeaea]' : 'bg-[#fff4e0]'}`}>
          <StatusBadge kind={s?.status ?? 'BEHIND'} size={36} />
          <div>
            <p className={`text-[18px] font-bold ${red ? 'text-mark-red' : 'text-mark-amber-ink'}`}>
              {s && (s.status === 'BEHIND' || s.status === 'AT_RISK') ? `You are ${statusTitle(s.status, s.margin)}` : 'If you fall behind'}
            </p>
            <p className="text-[15px] text-ink">Don't worry. Pick from this list, in this order:</p>
          </div>
        </div>
        <ol className="mt-4 space-y-3">
          {steps.map((t, i) => (
            <li key={t} className="flex items-start gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary text-[15px] font-bold text-white">{i + 1}</span>
              <span className="pt-1 text-[17px] text-ink">{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-[14px] text-muted">The app does not change your plan by itself. Rescheduling happens only when you edit the plan.</p>
        <div className="mt-4 rounded-2xl bg-info-bg p-3">
          <p className="mb-2 px-1 text-[17px] font-bold text-ink">Quick Actions</p>
          <div className="space-y-2">
            {actions.map((a) => (
              <button key={a.label} type="button" onClick={a.go} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white text-[16px] font-semibold text-ink">
                <Icon name={a.icon} size={20} className="text-primary" /> {a.label}
              </button>
            ))}
          </div>
        </div>
      </Screen>
    </>
  );
}
