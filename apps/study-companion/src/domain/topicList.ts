import { emptyProgress } from './progress';
import { dueState, type DueMap } from './schedule';
import type { ISODate } from './types';
import type { Mark, Progress, TopicRecord } from './types';

export type PaperFilter = 'all' | 1 | 2;
export type StatusFilter = 'notLearned' | 'flowMissing' | 'voiceMissing' | 'starred' | 'overdue';
export type SortKey = 'plan' | 'due' | 'hours' | 'mark';

export interface TopicFilter {
  search: string;
  paper: PaperFilter;
  /** Subject category ('' = all). */
  subject?: string;
  /** Tags: a topic matches if it has any of them (empty = any). */
  tags?: string[];
  marks: Mark[]; // empty = any
  status: StatusFilter[]; // all must hold
  sort: SortKey;
}

export const DEFAULT_FILTER: TopicFilter = { search: '', paper: 'all', marks: [], status: [], sort: 'plan' };

export function activeFilterCount(f: TopicFilter): number {
  return f.marks.length + f.status.length + (f.tags?.length ?? 0) + (f.sort !== 'plan' ? 1 : 0);
}

const MARK_RANK: Record<Mark, number> = { red: 0, amber: 1, green: 2, none: 3 };

function normalise(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
}

function matchesStatus(t: TopicRecord, p: Progress, s: StatusFilter, ctx: DueContext): boolean {
  switch (s) {
    case 'notLearned':
      return t.kind === 'topic' && p.learnState !== 2;
    case 'flowMissing':
      return t.kind === 'topic' && !p.flowDone;
    case 'voiceMissing':
      return t.kind === 'topic' && !p.voiceDone;
    case 'starred':
      return p.star;
    case 'overdue':
      return !!ctx.due && dueState(t.id, ctx.due, p, ctx.today)?.tone === 'overdue';
  }
}

/**
 * Plan order: Paper II then Paper I (as on Today), each in learn order;
 * habits go to the end of their paper.
 */
function planRank(t: TopicRecord): number {
  const paperBase = t.paper === 2 ? 0 : 1000;
  return paperBase + (t.learnOrder ?? 900);
}

export interface DueContext {
  due?: DueMap;
  today: ISODate;
}

export function filterTopics(
  topics: TopicRecord[],
  progress: Map<string, Progress>,
  f: TopicFilter,
  ctx: DueContext = { today: '' },
): TopicRecord[] {
  const q = normalise(f.search.trim());
  const get = (id: string) => progress.get(id) ?? emptyProgress(id);
  const out = topics.filter((t) => {
    if (f.paper !== 'all' && t.paper !== f.paper) return false;
    if (f.subject && t.subject !== f.subject) return false;
    if (f.tags?.length && !f.tags.some((tag) => t.tags?.includes(tag))) return false;
    const p = get(t.id);
    if (f.marks.length && !f.marks.includes(p.mark)) return false;
    if (!f.status.every((s) => matchesStatus(t, p, s, ctx))) return false;
    if (q) {
      const hay = normalise(`${t.id} ${t.name} ${t.subject} ${t.group} ${(t.tags ?? []).join(' ')}`);
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const cmp: Record<SortKey, (a: TopicRecord, b: TopicRecord) => number> = {
    plan: (a, b) => planRank(a) - planRank(b),
    due: (a, b) => {
      const da = ctx.due ? (dueState(a.id, ctx.due, get(a.id), ctx.today)?.date ?? '9999') : '9999';
      const db = ctx.due ? (dueState(b.id, ctx.due, get(b.id), ctx.today)?.date ?? '9999') : '9999';
      const doneA = ctx.due && dueState(a.id, ctx.due, get(a.id), ctx.today)?.tone === 'done' ? 1 : 0;
      const doneB = ctx.due && dueState(b.id, ctx.due, get(b.id), ctx.today)?.tone === 'done' ? 1 : 0;
      return doneA - doneB || (da < db ? -1 : da > db ? 1 : 0) || planRank(a) - planRank(b);
    },
    hours: (a, b) => b.hours - a.hours || planRank(a) - planRank(b),
    mark: (a, b) => MARK_RANK[get(a.id).mark] - MARK_RANK[get(b.id).mark] || planRank(a) - planRank(b),
  };
  return out.sort(cmp[f.sort]);
}

export interface SubjectSection {
  subject: string;
  paper: 1 | 2;
  topics: TopicRecord[];
}

/**
 * Subject categories in plan order: Paper II subjects first, then Paper I,
 * each subject placed where its first topic appears in the learn order.
 */
export function subjectCategories(topics: TopicRecord[]): { subject: string; paper: 1 | 2; count: number }[] {
  const first = new Map<string, { subject: string; paper: 1 | 2; rank: number; count: number }>();
  for (const t of topics) {
    const key = `${t.paper}|${t.subject}`;
    const e = first.get(key);
    if (e) {
      e.count++;
      e.rank = Math.min(e.rank, planRank(t));
    } else first.set(key, { subject: t.subject, paper: t.paper, rank: planRank(t), count: 1 });
  }
  return [...first.values()].sort((a, b) => a.rank - b.rank).map(({ subject, paper, count }) => ({ subject, paper, count }));
}

/** Splits an already filtered and sorted list into subject sections (order of sections = subjectCategories). */
export function groupBySubject(list: TopicRecord[], all: TopicRecord[]): SubjectSection[] {
  const order = subjectCategories(all);
  return order
    .map((c) => ({ subject: c.subject, paper: c.paper, topics: list.filter((t) => t.subject === c.subject && t.paper === c.paper) }))
    .filter((s) => s.topics.length > 0);
}

/** Every tag in use, standard ones first, then your own alphabetically. */
export function allTags(topics: TopicRecord[], standard: readonly string[]): string[] {
  const used = new Set(topics.flatMap((t) => t.tags ?? []));
  const custom = [...used].filter((t) => !standard.includes(t)).sort((a, b) => a.localeCompare(b));
  return [...standard, ...custom];
}
