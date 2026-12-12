import { useHideCompleted } from '../data/hooks';
import { Icon } from './Icon';

/**
 * Switch that hides topics already done for the round being shown.
 * It is only a view setting: the plan, dates and ticks are never removed.
 */
export function HideCompletedToggle({ hidden }: { hidden: number }) {
  const [on, setOn] = useHideCompleted();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => setOn(!on)}
      className={`flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-[14px] font-semibold ${
        on ? 'border-primary bg-primary-soft text-primary' : 'border-line bg-white text-ink'
      }`}
    >
      <span className={`relative inline-block h-5 w-9 rounded-full transition-colors ${on ? 'bg-primary' : 'bg-faint'}`} aria-hidden="true">
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
      Hide completed
      {on && hidden > 0 && (
        <span className="flex items-center gap-1 text-[12px] font-normal text-muted">
          <Icon name="check" size={12} strokeWidth={3} /> {hidden} hidden
        </span>
      )}
    </button>
  );
}
