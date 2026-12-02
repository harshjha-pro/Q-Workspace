import { useMemo, useState } from 'react';
import { AppBar, Screen, EmptyState } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { Sheet } from '../components/Sheet';
import { TopicRow } from '../components/TopicBits';
import { useEngine } from '../data/engine';
import { useProgressMap, useTopics } from '../data/hooks';
import { dueState } from '../domain/schedule';
import { emptyProgress } from '../domain/progress';
import {
  activeFilterCount,
  DEFAULT_FILTER,
  filterTopics,
  type SortKey,
  type StatusFilter,
  type TopicFilter,
} from '../domain/topicList';
import type { Mark } from '../domain/types';
import { navigate } from '../router';

const STORE_KEY = 'sc-topic-filter';

function loadFilter(): TopicFilter {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    return raw ? { ...DEFAULT_FILTER, ...JSON.parse(raw) } : DEFAULT_FILTER;
  } catch {
    return DEFAULT_FILTER;
  }
}

function Chip({
  on,
  onClick,
  children,
  label,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-[15px] font-medium transition-colors ${
        on ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink active:bg-field'
      }`}
    >
      {children}
    </button>
  );
}

const MARK_OPTS: { v: Mark; label: string; dot: string }[] = [
  { v: 'green', label: 'GREEN', dot: 'bg-mark-green' },
  { v: 'amber', label: 'AMBER', dot: 'bg-mark-amber' },
  { v: 'red', label: 'RED', dot: 'bg-mark-red' },
  { v: 'none', label: 'Not marked', dot: 'bg-mark-none' },
];
const STATUS_OPTS: { v: StatusFilter; label: string }[] = [
  { v: 'overdue', label: 'Overdue' },
  { v: 'notLearned', label: 'Not learned' },
  { v: 'flowMissing', label: 'Flowchart missing' },
  { v: 'voiceMissing', label: 'Voice missing' },
  { v: 'starred', label: 'Starred' },
];
const SORT_OPTS: { v: SortKey; label: string }[] = [
  { v: 'plan', label: 'Plan order' },
  { v: 'due', label: 'Due date (soonest first)' },
  { v: 'hours', label: 'Hours (most first)' },
  { v: 'mark', label: 'Mark (RED first)' },
];

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function TopicsScreen() {
  const topics = useTopics();
  const progress = useProgressMap();
  const [filter, setFilterState] = useState<TopicFilter>(loadFilter);
  const [sheet, setSheet] = useState(false);

  const setFilter = (f: TopicFilter) => {
    setFilterState(f);
    sessionStorage.setItem(STORE_KEY, JSON.stringify(f));
  };

  const engine = useEngine();
  const ctx = useMemo(() => ({ due: engine?.due, today: engine?.today ?? '' }), [engine?.due, engine?.today]);
  const list = useMemo(
    () => (topics && progress ? filterTopics(topics, progress, filter, ctx) : []),
    [topics, progress, filter, ctx],
  );
  const extra = activeFilterCount(filter);

  return (
    <>
      <AppBar title="Topics" back="today" />
      <Screen>
        <label className="relative block">
          <span className="sr-only">Search topics</span>
          <Icon name="search" size={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={filter.search}
            onChange={(e) => setFilter({ ...filter, search: e.target.value })}
            placeholder={`Search ${topics?.length ?? 78} topics…`}
            className="h-12 w-full rounded-2xl bg-field pr-4 pl-11 text-[16px] text-ink placeholder:text-muted focus:bg-white focus:ring-2 focus:ring-mark-none focus:outline-none"
          />
        </label>

        <div className="mt-3 flex items-center gap-2">
          <Chip on={filter.paper === 'all'} onClick={() => setFilter({ ...filter, paper: 'all' })}>All</Chip>
          <Chip on={filter.paper === 1} onClick={() => setFilter({ ...filter, paper: 1 })}>Paper I</Chip>
          <Chip on={filter.paper === 2} onClick={() => setFilter({ ...filter, paper: 2 })}>Paper II</Chip>
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-label={`More filters${extra ? `, ${extra} active` : ''}`}
            className="relative ml-auto grid h-11 w-11 place-items-center rounded-full border border-line bg-white text-ink active:bg-field"
          >
            <Icon name="sliders" size={20} />
            {extra > 0 && (
              <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-mark-red px-1 text-[11px] font-bold text-white">
                {extra}
              </span>
            )}
          </button>
        </div>

        <p className="mt-3 mb-2 text-[14px] text-muted" aria-live="polite">
          {topics ? `${list.length} of ${topics.length} topics` : 'Loading…'}
        </p>

        {topics && list.length === 0 ? (
          <EmptyState title="No topics match" body="Clear the search or filters to see all topics." />
        ) : (
          <ul className="space-y-2.5">
            {list.map((t) => (
              <TopicRow
                key={t.id}
                topic={t}
                progress={progress?.get(t.id) ?? emptyProgress(t.id)}
                due={engine ? dueState(t.id, engine.due, progress?.get(t.id), engine.today) : null}
                onOpen={() => navigate(`topics/${t.id}`)}
              />
            ))}
          </ul>
        )}
      </Screen>

      <Sheet
        open={sheet}
        title="Filter and sort"
        onClose={() => setSheet(false)}
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setFilter({ ...DEFAULT_FILTER, search: filter.search, paper: filter.paper })}
              className="min-h-12 flex-1 rounded-xl border border-line font-semibold text-ink active:bg-field"
            >
              Reset
            </button>
            <button type="button" onClick={() => setSheet(false)} className="min-h-12 flex-1 rounded-xl bg-primary font-semibold text-white">
              Show {list.length}
            </button>
          </div>
        }
      >
        <h3 className="mb-2 text-[15px] font-semibold text-muted">Mark</h3>
        <div className="flex flex-wrap gap-2">
          {MARK_OPTS.map((o) => (
            <Chip key={o.v} on={filter.marks.includes(o.v)} onClick={() => setFilter({ ...filter, marks: toggle(filter.marks, o.v) })}>
              <span className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${o.dot}`} aria-hidden="true" />
                {o.label}
              </span>
            </Chip>
          ))}
        </div>
        <h3 className="mt-5 mb-2 text-[15px] font-semibold text-muted">Status</h3>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTS.map((o) => (
            <Chip key={o.v} on={filter.status.includes(o.v)} onClick={() => setFilter({ ...filter, status: toggle(filter.status, o.v) })}>
              {o.label}
            </Chip>
          ))}
        </div>
        <h3 className="mt-5 mb-2 text-[15px] font-semibold text-muted">Sort</h3>
        <div role="radiogroup" aria-label="Sort" className="space-y-1">
          {SORT_OPTS.map((o) => (
            <label key={o.v} className="flex min-h-11 items-center gap-3 rounded-xl px-2 active:bg-field">
              <input
                type="radio"
                name="sort"
                checked={filter.sort === o.v}
                onChange={() => setFilter({ ...filter, sort: o.v })}
                className="h-5 w-5 accent-[var(--color-primary)]"
              />
              <span className="text-[16px]">{o.label}</span>
            </label>
          ))}
        </div>
      </Sheet>
    </>
  );
}
