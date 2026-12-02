import { useLiveQuery } from 'dexie-react-hooks';
import { AppBar, Card, EmptyState, InfoBox, Screen, SectionTitle, TopLink } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { db, getSetting } from '../data/db';
import { phaseForDate } from '../domain/calendar';
import { formatDayMonthYear, formatLong, todayISO } from '../domain/dates';
import { navigate } from '../router';

/** Today shell for M1: header, plan card and a pointer to Topics. The schedule lands in M2. */
export function TodayScreen() {
  const plan = useLiveQuery(() => db.plan.toCollection().first(), []);
  const today = todayISO();
  const phase = plan ? phaseForDate(today, plan.meta.phases) : null;
  const last = plan?.meta.phases[plan.meta.phases.length - 1];

  return (
    <>
      <AppBar title="Study Companion" action={{ icon: 'gear', label: 'Settings', onClick: () => navigate('settings') }} />
      <Screen>
        <p className="flex items-center gap-2 text-[19px] font-semibold text-ink">
          <Icon name="calendar" size={22} className="text-primary" />
          {formatLong(today)}
        </p>
        {plan && phase && last && (
          <div className="mt-3 rounded-2xl bg-info-bg px-4 py-3">
            <p className="text-[17px] font-semibold text-ink">{plan.meta.title.replace(/ plan$/i, '')}</p>
            <p className="text-[15px] text-ink">
              Phase {phase.id} · {formatDayMonthYear(plan.meta.phases[0].start)} – {formatDayMonthYear(last.end)}
            </p>
          </div>
        )}
        <SectionTitle right={<TopLink to="plan">View Plan</TopLink>}>Today&apos;s Study Plan</SectionTitle>
        <EmptyState title="Your daily list arrives in M2" body="The schedule engine will fill this with today's topics, habits and due items." />
        <button
          type="button"
          onClick={() => navigate('topics')}
          className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-primary text-[17px] font-semibold text-white active:bg-navy"
        >
          Open Topics <Icon name="chevronRight" size={20} />
        </button>
      </Screen>
    </>
  );
}

export function ComingSoon({ title, milestone, items, back = 'today' }: { title: string; milestone: string; items: string[]; back?: string }) {
  return (
    <>
      <AppBar title={title} back={back} />
      <Screen>
        <EmptyState title={`${title} arrives in ${milestone}`} body="Everything you record now is kept and will show up here." />
        <Card className="mt-4 px-4 py-3">
          <p className="mb-1 text-[14px] font-semibold text-muted">Planned for this screen</p>
          <ul className="list-disc space-y-1 pl-5 text-[15px]">
            {items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </Card>
      </Screen>
    </>
  );
}

export function SettingsScreen() {
  const info = useLiveQuery(async () => {
    const seedVersion = await getSetting<number | null>('seedVersion', null);
    const persist = await getSetting<boolean | null>('persistGranted', null);
    const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
    return { seedVersion, persist, usedMB: est?.usage != null ? est.usage / 1_048_576 : null };
  }, []);
  return (
    <>
      <AppBar title="Settings" back="today" />
      <Screen>
        <Card className="divide-y divide-line">
          <Row label="Seed version" value={info?.seedVersion != null ? String(info.seedVersion) : '—'} />
          <Row
            label="Persistent storage"
            value={info?.persist == null ? 'Asked after your first tick' : info.persist ? 'Granted' : 'Not granted'}
          />
          <Row label="Storage used" value={info?.usedMB != null ? `${info.usedMB.toFixed(1)} MB` : '—'} />
          <Row label="App version" value={__APP_VERSION__} />
        </Card>
        <div className="mt-4">
          <InfoBox>Dates, daily hours, off-day ledger, backup and Plan Admin arrive in M2–M4.</InfoBox>
        </div>
      </Screen>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-h-13 items-center justify-between px-4 py-3 text-[16px]">
      <span className="text-ink">{label}</span>
      <span className="text-muted tabular">{value}</span>
    </div>
  );
}
