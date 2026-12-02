import { useLiveQuery } from 'dexie-react-hooks';
import { AppBar, Card, EmptyState, InfoBox, Screen } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { getSetting } from '../data/db';
import { navigate } from '../router';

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
        <Card className="mt-4 divide-y divide-line">
          <LinkRow label="Rest-day ledger" to="settings/offdays" />
          <LinkRow label="Mark a day off" to="plan/off" />
          <LinkRow label="Status explanation" to="status" />
        </Card>
        <div className="mt-4">
          <InfoBox>Editing dates and daily hours, backup and restore, and Plan Admin arrive in M4.</InfoBox>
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

function LinkRow({ label, to }: { label: string; to: string }) {
  return (
    <button type="button" onClick={() => navigate(to)} className="flex min-h-13 w-full items-center justify-between px-4 py-3 text-left text-[16px] text-ink active:bg-field">
      {label}
      <Icon name="chevronRight" size={18} className="text-muted" />
    </button>
  );
}
