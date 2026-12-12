import { useLiveQuery } from 'dexie-react-hooks';
import { AppBar, Card, EmptyState, InfoBox, Screen } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { getSetting } from '../data/db';
import { getOverride, saveOverride } from '../data/actions';
import { useOverride } from '../data/hooks';
import { toast } from '../components/Toast';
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
        <ResetMoves />
        <div className="mt-4">
          <InfoBox>Plan dates and topic edits are on the Edit tab. Backup and restore arrive in M4.</InfoBox>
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

function ResetMoves() {
  const ov = useOverride();
  const moved = !!(ov?.learn || ov?.revise || Object.keys(ov?.topics ?? {}).length);
  const tagged = Object.keys(ov?.tags ?? {}).length;
  if (!moved && !tagged) return null;
  return (
    <Card className="mt-4 divide-y divide-line">
      {moved && (
        <button
          type="button"
          onClick={async () => {
            if (!confirm('Undo every move and every edited name, duration and subject?')) return;
            const cur = await getOverride();
            await saveOverride({ tags: cur.tags }, 'Reset moved topics');
            toast('Plan edits reset to the original plan', { undo: true });
          }}
          className="flex min-h-13 w-full items-center px-4 py-3 text-left text-[16px] font-semibold text-mark-red"
        >
          Reset moved and edited topics to the original plan
        </button>
      )}
      {tagged > 0 && (
        <button
          type="button"
          onClick={async () => {
            if (!confirm(`Reset tags on ${tagged} topic(s) to the defaults?`)) return;
            const cur = await getOverride();
            await saveOverride({ learn: cur.learn, revise: cur.revise }, 'Reset tags');
            toast('Tags reset to defaults', { undo: true });
          }}
          className="flex min-h-13 w-full items-center px-4 py-3 text-left text-[16px] font-semibold text-mark-red"
        >
          Reset edited tags ({tagged})
        </button>
      )}
    </Card>
  );
}
