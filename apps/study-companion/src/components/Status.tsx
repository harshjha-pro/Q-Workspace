import type { StatusKind } from '../domain/status';
import { Icon, type IconName } from './Icon';

export const STATUS_UI: Record<StatusKind, { title: string; icon: IconName; card: string; badge: string; text: string; blurb: string }> = {
  AHEAD: {
    title: 'Ahead',
    icon: 'arrowUp',
    card: 'bg-info-bg border-[#bcd6f6]',
    badge: 'bg-mark-none',
    text: 'text-primary',
    blurb: 'You are completing more than planned.',
  },
  ON_TRACK: {
    title: 'On Track',
    icon: 'check',
    card: 'bg-ok-bg border-ok-line',
    badge: 'bg-ok',
    text: 'text-ok',
    blurb: "Keep going! You're on schedule.",
  },
  BEHIND: {
    title: 'Behind',
    icon: 'exclaim',
    card: 'bg-[#fff4e0] border-[#f6d79b]',
    badge: 'bg-mark-amber',
    text: 'text-mark-amber-ink',
    blurb: 'A day or two behind. Use buffer days or the catch-up plan.',
  },
  AT_RISK: {
    title: 'At Risk',
    icon: 'exclaim',
    card: 'bg-[#fdeaea] border-[#f3b9b9]',
    badge: 'bg-mark-red',
    text: 'text-mark-red',
    blurb: 'The phase cannot finish on time at this pace. Follow the catch-up plan.',
  },
};

export function statusTitle(kind: StatusKind, margin: number): string {
  if (kind === 'AHEAD') return `Ahead (+${margin} day${margin === 1 ? '' : 's'})`;
  if (kind === 'BEHIND') return `Behind (−${-margin} day${margin === -1 ? '' : 's'})`;
  return STATUS_UI[kind].title;
}

export function StatusBadge({ kind, size = 44 }: { kind: StatusKind; size?: number }) {
  const ui = STATUS_UI[kind];
  return (
    <span className={`grid shrink-0 place-items-center rounded-full text-white ${ui.badge}`} style={{ width: size, height: size }} aria-hidden="true">
      <Icon name={ui.icon} size={size * 0.55} strokeWidth={3} />
    </span>
  );
}

/** The large status card from the Today mockup. */
export function StatusCard({
  kind,
  margin,
  buffer,
  onClick,
  sub,
}: {
  kind: StatusKind;
  margin: number;
  buffer: number;
  onClick?: () => void;
  sub?: string;
}) {
  const ui = STATUS_UI[kind];
  const body = (
    <>
      <StatusBadge kind={kind} />
      <span className="min-w-0 flex-1 text-left">
        <span className={`block text-[22px] leading-tight font-bold ${ui.text}`}>{statusTitle(kind, margin)}</span>
        <span className="block text-[15px] text-ink">{sub ?? ui.blurb}</span>
        <span className="mt-0.5 block text-[14px] font-semibold text-ink tabular">
          Buffer {buffer} day{buffer === 1 ? '' : 's'}
        </span>
      </span>
      {onClick && <Icon name="chevronRight" size={20} className="shrink-0 text-muted" />}
    </>
  );
  const cls = `flex w-full items-center gap-3 rounded-2xl border px-4 py-3 ${ui.card}`;
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} active:opacity-80`} aria-label={`Status: ${statusTitle(kind, margin)}, buffer ${buffer} days. Tap for details.`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Small round tick control: empty, half (in progress) or green check. */
export function StateCircle({
  state,
  label,
  onClick,
}: {
  state: 'todo' | 'progress' | 'done';
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full active:bg-field"
    >
      {state === 'done' ? (
        <span className="grid h-7 w-7 place-items-center rounded-full bg-ok text-white">
          <Icon name="check" size={17} strokeWidth={3} />
        </span>
      ) : state === 'progress' ? (
        <span className="h-7 w-7 rounded-full border-2 border-mark-none" style={{ background: 'linear-gradient(90deg, var(--color-mark-none) 50%, #fff 50%)' }} />
      ) : (
        <span className="h-7 w-7 rounded-full border-2 border-faint bg-white" />
      )}
    </button>
  );
}

export function PaperDot({ paper }: { paper: 1 | 2 }) {
  return <span className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${paper === 1 ? 'bg-paper1' : 'bg-paper2'}`} aria-label={`Paper ${paper === 1 ? 'I' : 'II'}`} role="img" />;
}
