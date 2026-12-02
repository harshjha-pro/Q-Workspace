import { useLiveQuery } from 'dexie-react-hooks';
import { AppBar, Card, EmptyState, Screen, SectionTitle } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { setFlag } from '../data/actions';
import { db } from '../data/db';
import { useEngine } from '../data/engine';
import { planDayOf } from '../domain/calendar';
import { formatLong } from '../domain/dates';
import { clinicTopics } from '../domain/today';
import { navigate } from '../router';

export const CLINIC_STEPS = ['Re-learn from the book', 'Solve 10 questions', 'Redraw the flowchart', 'Re-record the voice note', 'Retest'];
const STEP_COLORS = ['bg-primary', 'bg-primary', 'bg-mark-amber', 'bg-[#1b6b3a]', 'bg-primary'];

export function ClinicScreen({ date }: { date: string }) {
  const e = useEngine();
  const key = `clinic:${date}`;
  const state = useLiveQuery(async () => ((await db.settings.get(key))?.value as Record<string, boolean[]> | undefined) ?? {}, [key]);
  if (!e || !state) return <AppBar title="Saturday Clinic" back="today" />;

  const phase = e.seed.meta.phases.find((p) => date >= p.start && date <= p.end) ?? e.day.phase;
  const n = planDayOf(phase.start, date, e.off);
  const topics = n ? clinicTopics(e.seed, phase, n, e.progress) : [];

  const toggle = (id: string, i: number) => {
    const steps = [...(state[id] ?? [false, false, false, false, false])];
    steps[i] = !steps[i];
    void setFlag(key, { ...state, [id]: steps });
  };

  return (
    <>
      <AppBar title="Saturday Clinic" back="today" />
      <Screen>
        <div className="flex flex-col items-center text-center">
          <span className="grid h-20 w-20 place-items-center rounded-3xl bg-info-bg text-primary">
            <Icon name="clipboard" size={44} strokeWidth={1.6} />
          </span>
          <h2 className="mt-3 text-[24px] font-bold text-ink">Saturday Clinic</h2>
          <p className="text-[16px] text-muted">5-Step Check for RED Topics · {formatLong(date)}</p>
        </div>
        <ol className="mt-4 space-y-2">
          {CLINIC_STEPS.map((s, i) => (
            <li key={s} className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-3">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-[15px] font-bold text-white ${STEP_COLORS[i]}`}>{i + 1}</span>
              <span className="text-[17px] text-ink">{s}</span>
            </li>
          ))}
        </ol>

        <SectionTitle>RED topics in this block</SectionTitle>
        {topics.length === 0 ? (
          <EmptyState title="No RED topics this block" body="Use the clinic for your AMBER topics instead." />
        ) : (
          <Card className="divide-y divide-line">
            {topics.map((t) => {
              const steps = state[t.id] ?? [];
              const done = steps.filter(Boolean).length;
              return (
                <div key={t.id} className="px-4 py-3">
                  <button type="button" onClick={() => navigate(`topics/${t.id}`)} className="flex w-full items-center gap-2 text-left">
                    <span className="h-3 w-3 rounded-full bg-mark-red" aria-label="RED" role="img" />
                    <span className="flex-1 text-[16px] font-semibold text-ink">{t.name}</span>
                    <span className="text-[13px] text-muted tabular">{done}/5</span>
                  </button>
                  <div className="mt-2 grid grid-cols-5 gap-1.5" role="group" aria-label={`Clinic steps for ${t.name}`}>
                    {CLINIC_STEPS.map((s, i) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={!!steps[i]}
                        aria-label={`Step ${i + 1}: ${s}`}
                        onClick={() => toggle(t.id, i)}
                        className={`min-h-11 rounded-xl text-[15px] font-bold ${steps[i] ? 'bg-ok text-white' : 'border border-line bg-white text-ink'}`}
                      >
                        {steps[i] ? '✓' : i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </Card>
        )}
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-ok-line bg-ok-bg px-4 py-3">
          <Icon name="bulb" size={24} className="shrink-0 text-mark-amber" />
          <p className="text-[15px] text-ink">After the retest, update the topic's mark: GREEN if 8 or more of 10 are right.</p>
        </div>
      </Screen>
    </>
  );
}
