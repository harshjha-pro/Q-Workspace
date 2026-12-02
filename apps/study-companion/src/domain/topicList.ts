import { emptyProgress } from './progress';
import type { Mark, Progress, TopicRecord } from './types';

export type PaperFilter = 'all' | 1 | 2;
export type StatusFilter = 'notLearned' | 'flowMissing' | 'voiceMissing' | 'starred';
export type SortKey = 'plan' | 'hours' | 'mark';

export interface TopicFilter {
  search: string;
  paper: PaperFilter;
  marks: Mark[]; // empty = any
  status: StatusFilter[]; // all must hold
  sort: SortKey;
}

export const DEFAULT_FILTER: TopicFilter = { search: '', paper: 'all', marks: [], status: [], sort: 'plan' };

export function activeFilterCount(f: TopicFilter): number {
  return f.marks.length + f.status.length + (f.sort !== 'plan' ? 1 : 0);
}

const MARK_RANK: Record<Mark, number> = { red: 0, amber: 1, green: 2, none: 3 };

function normalise(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
}

function matchesStatus(t: TopicRecord, p: Progress, s: StatusFilter): boolean {
  switch (s) {
    case 'notLearned':
      return t.kind === 'topic' && p.learnState !== 2;
    case 'flowMissing':
      return t.kind === 'topic' && !p.flowDone;
    case 'voiceMissing':
      return t.kind === 'topic' && !p.voiceDone;
    case 'starred':
      return p.star;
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

export function filterTopics(
  topics: TopicRecord[],
  progress: Map<string, Progress>,
  f: TopicFilter,
): TopicRecord[] {
  const q = normalise(f.search.trim());
  const get = (id: string) => progress.get(id) ?? emptyProgress(id);
  const out = topics.filter((t) => {
    if (f.paper !== 'all' && t.paper !== f.paper) return false;
    const p = get(t.id);
    if (f.marks.length && !f.marks.includes(p.mark)) return false;
    if (!f.status.every((s) => matchesStatus(t, p, s))) return false;
    if (q) {
      const hay = normalise(`${t.id} ${t.name} ${t.subject} ${t.group}`);
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const cmp: Record<SortKey, (a: TopicRecord, b: TopicRecord) => number> = {
    plan: (a, b) => planRank(a) - planRank(b),
    hours: (a, b) => b.hours - a.hours || planRank(a) - planRank(b),
    mark: (a, b) => MARK_RANK[get(a.id).mark] - MARK_RANK[get(b.id).mark] || planRank(a) - planRank(b),
  };
  return out.sort(cmp[f.sort]);
}
