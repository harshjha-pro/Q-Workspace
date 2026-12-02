import type { ReactNode } from 'react';
import { goBack, navigate } from '../router';
import { Icon, type IconName } from './Icon';

/** Navy header bar from the mockups: optional back arrow, title, optional right action. */
export function AppBar({
  title,
  back,
  action,
}: {
  title: string;
  back?: string;
  action?: { icon: IconName; label: string; onClick: () => void };
}) {
  return (
    <header className="pt-safe sticky top-0 z-20 bg-navy text-white">
      <div className="flex h-14 items-center gap-1 px-2">
        {back !== undefined ? (
          <button
            type="button"
            onClick={() => goBack(back)}
            aria-label="Back"
            className="grid h-11 w-11 place-items-center rounded-full active:bg-white/10"
          >
            <Icon name="back" />
          </button>
        ) : (
          <span className="w-2" />
        )}
        <h1 className="flex-1 truncate text-[19px] font-semibold">{title}</h1>
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            aria-label={action.label}
            className="grid h-11 w-11 place-items-center rounded-full active:bg-white/10"
          >
            <Icon name={action.icon} size={24} />
          </button>
        )}
      </div>
    </header>
  );
}

const TABS: { key: string; label: string; icon: IconName }[] = [
  { key: 'today', label: 'Today', icon: 'home' },
  { key: 'plan', label: 'Plan', icon: 'calendar' },
  { key: 'topics', label: 'Topics', icon: 'book' },
  { key: 'tests', label: 'Tests', icon: 'tests' },
  { key: 'progress', label: 'Progress', icon: 'chart' },
];

export function TabBar({ active }: { active: string }) {
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[640px] border-t border-line bg-white"
    >
      <ul className="grid h-16 grid-cols-5">
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <li key={t.key}>
              <a
                href={`#/${t.key}`}
                aria-current={on ? 'page' : undefined}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-[12px] ${
                  on ? 'font-semibold text-primary' : 'text-muted'
                }`}
              >
                {on ? <SolidTabIcon name={t.icon} /> : <Icon name={t.icon} size={24} strokeWidth={1.8} />}
                {t.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Filled versions of the tab icons for the active tab, as in the mockups. */
function SolidTabIcon({ name }: { name: IconName }) {
  const shapes: Partial<Record<IconName, [string, string]>> = {
    home: ['M3 10a2 2 0 0 1 .7-1.5l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M10 21v-6.5h4V21'],
    calendar: ['M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 2v4M16 2v4', 'M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01'],
    book: ['M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z', 'M12 7v12'],
    tests: ['M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19z', 'm8 12 3 3 5-6'],
  };
  const s = shapes[name];
  if (!s) return <Icon name={name} size={24} strokeWidth={2.4} />;
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <path d={s[0]} fill="currentColor" stroke="currentColor" strokeWidth={2} />
      <path d={s[1]} fill="none" stroke="#fff" strokeWidth={2.2} />
    </svg>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return <main className="px-4 pt-4 pb-28">{children}</main>;
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-card shadow-[0_1px_2px_rgba(16,40,80,0.05)] ${className}`}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-6 mb-2 flex items-center justify-between">
      <h2 className="text-[18px] font-bold text-ink">{children}</h2>
      {right}
    </div>
  );
}

export function InfoBox({ children, tone = 'info', icon = 'info' }: { children: ReactNode; tone?: 'info' | 'ok' | 'note'; icon?: IconName }) {
  const bg = tone === 'ok' ? 'bg-ok-bg text-ok' : tone === 'note' ? 'bg-note-bg text-mark-amber-ink' : 'bg-info-bg text-primary';
  return (
    <div className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${bg}`}>
      <Icon name={icon} size={22} className="mt-0.5 shrink-0" />
      <div className="text-[15px] leading-snug text-ink">{children}</div>
    </div>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <Card className="px-5 py-8 text-center">
      <p className="text-[17px] font-semibold text-ink">{title}</p>
      <p className="mt-1 text-[15px] text-muted">{body}</p>
    </Card>
  );
}

export function TopLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <button type="button" onClick={() => navigate(to)} className="flex min-h-11 items-center gap-0.5 text-[14px] font-semibold text-primary">
      {children}
      <Icon name="chevronRight" size={16} />
    </button>
  );
}
