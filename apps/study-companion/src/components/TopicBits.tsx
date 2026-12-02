import { formatShort } from '../domain/dates';
import { MARK_LABELS, ticks, ticksA11yLabel } from '../domain/progress';
import type { DueState } from '../domain/schedule';
import type { Mark, Progress, TopicRecord } from '../domain/types';
import { Icon } from './Icon';

export const MARK_BG: Record<Mark, string> = {
  none: 'bg-mark-none',
  green: 'bg-mark-green',
  amber: 'bg-mark-amber',
  red: 'bg-mark-red',
};

/** Leading colour dot for a topic's mark; always paired with a text label for screen readers. */
export function MarkDot({ mark, size = 12 }: { mark: Mark; size?: number }) {
  return (
    <span
      role="img"
      aria-label={`Mark: ${MARK_LABELS[mark]}`}
      className={`inline-block shrink-0 rounded-full ${MARK_BG[mark]}`}
      style={{ width: size, height: size }}
    />
  );
}

/** The six progress dots (Learn, Flow, Voice, R1, R2, R3): filled green when done. */
export function ProgressDots({ progress, size = 14 }: { progress: Progress; size?: number }) {
  return (
    <span role="img" aria-label={ticksA11yLabel(progress)} className="flex items-center gap-[7px]">
      {ticks(progress).map((t) => (
        <span
          key={t.key}
          className={`inline-block rounded-full ${t.done ? 'bg-mark-green' : 'border-[1.5px] border-faint bg-white'}`}
          style={{ width: size, height: size }}
        />
      ))}
    </span>
  );
}

export function topicMeta(t: TopicRecord): string {
  return `${t.id} · ${t.hours} h · ${t.subject}${t.tags?.length ? ` · ${t.tags.join(', ')}` : ''}`;
}

export const DUE_TONE: Record<DueState['tone'], string> = {
  overdue: 'bg-[#fdeaea] text-mark-red',
  today: 'bg-[#fff4e0] text-mark-amber-ink',
  upcoming: 'bg-info-bg text-primary',
  done: 'bg-ok-bg text-ok',
};

export function DueChip({ due }: { due: DueState }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-[12px] font-semibold tabular ${DUE_TONE[due.tone]}`}>{due.label}</span>;
}

export function TopicRow({ topic, progress, onOpen, due }: { topic: TopicRecord; progress: Progress; onOpen: () => void; due?: DueState | null }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-left shadow-[0_1px_2px_rgba(16,40,80,0.05)] active:bg-field"
      >
        <span className="flex-1 min-w-0">
          <span className="flex items-start gap-2.5">
            <span className="mt-[7px] flex"><MarkDot mark={progress.mark} /></span>
            <span className="line-clamp-2 text-[17px] leading-snug font-semibold text-ink">{topic.name}</span>
            {progress.star && (
              <Icon name="star" size={16} fill="currentColor" className="mt-1 shrink-0 text-star" />
            )}
          </span>
          <span className="mt-0.5 block pl-[22px] text-[14px] text-muted tabular">{topicMeta(topic)}</span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 pl-[22px]">
            {topic.kind === 'habit' ? (
              <span className="text-[13px] font-medium text-star">Daily habit · tick it on Today</span>
            ) : (
              <>
                <ProgressDots progress={progress} />
                {due && <DueChip due={due} />}
              </>
            )}
          </span>
        </span>
        <Icon name="chevronRight" size={20} className="shrink-0 text-muted" />
      </button>
    </li>
  );
}

export function tickDateLabel(on: string | null): string {
  return on ? formatShort(on) : '—';
}
