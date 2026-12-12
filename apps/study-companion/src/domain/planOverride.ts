import { allocate, capacityOf, dayTemplate, phaseItems, roundOf } from './allocate';
import { nthStudyDay, planDayOf, isStudyDay, type OffSet } from './calendar';
import { addDays } from './dates';
import { paperKey } from './seed';
import { layoutPhases, validateSettings, type PlanSettings } from './phaseLayout';
import type { ISODate, PaperKey, Phase, Seed } from './types';

/**
 * Your edits to the plan, stored separately from the seed (the seed file is
 * never changed). Applying an override gives the effective plan the whole
 * engine runs on; progress stays linked by topic ID.
 */
export interface PlanOverride {
  /** Learn order per paper (Phase 1). */
  learn?: Partial<Record<PaperKey, string[]>>;
  /** Revision order per phase id ('2', '3', '4') and paper. */
  revise?: Record<string, Partial<Record<PaperKey, string[]>>>;
  /** Tags per topic id; replaces the seed's tags for that topic. */
  tags?: Record<string, string[]>;
  /** Edited details per topic id (name, hours, subject). */
  topics?: Record<string, TopicEdit>;
  /** Start date and days / buffer / daily hours per phase. */
  plan?: PlanSettings;
}

export interface TopicEdit {
  name?: string;
  hours?: number;
  subject?: string;
}

/** Checks a topic edit; returns messages, empty when valid. */
export function validateTopicEdit(e: TopicEdit): string[] {
  const out: string[] = [];
  if (e.name !== undefined && !e.name.trim()) out.push('Name cannot be empty');
  if (e.hours !== undefined && !(e.hours >= 0.5 && e.hours <= 100)) out.push('Hours must be between 0.5 and 100');
  if (e.subject !== undefined && !e.subject.trim()) out.push('Subject cannot be empty');
  return out;
}

/** Applies your detail edits to one topic (used for both the plan and the topic list). */
export function editedTopic<T extends { id: string; name: string; hours: number; subject: string; tags?: string[] }>(t: T, ov: PlanOverride | null | undefined): T {
  if (!ov) return t;
  const e = ov.topics?.[t.id];
  const tags = ov.tags?.[t.id];
  if (!e && !tags) return t;
  const ok = e && validateTopicEdit(e).length === 0 ? e : undefined;
  return {
    ...t,
    ...(ok?.name !== undefined ? { name: ok.name.trim() } : {}),
    ...(ok?.hours !== undefined ? { hours: ok.hours } : {}),
    ...(ok?.subject !== undefined ? { subject: ok.subject.trim() } : {}),
    ...(tags ? { tags } : {}),
  };
}

export const TAG_OPTIONS = ['Theory', 'Practical', 'Conceptual', 'Factual'] as const;

function samePermutation(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const s = new Set(a);
  return b.every((x) => s.has(x)) && s.size === a.length;
}

/** The effective plan: seed + your override. Invalid parts of the override are ignored. */
export function applyOverride(seed: Seed, ov: PlanOverride | null | undefined): Seed {
  if (!ov) return seed;
  const learn = { ...seed.order.learn };
  for (const key of ['paper1', 'paper2'] as const) {
    const o = ov.learn?.[key];
    if (o && samePermutation(o, seed.order.learn[key])) learn[key] = o;
  }
  const byPhase: Record<string, Record<PaperKey, string[]>> = { ...(seed.order.byPhase ?? {}) };
  for (const [ph, perPaper] of Object.entries(ov.revise ?? {})) {
    const base = byPhase[ph] ?? seed.order.revise;
    const next = { ...base };
    for (const key of ['paper1', 'paper2'] as const) {
      const o = perPaper[key];
      if (o && samePermutation(o, seed.order.revise[key])) next[key] = o;
    }
    byPhase[ph] = next;
  }
  const topics = ov.tags || ov.topics ? seed.topics.map((t) => editedTopic(t, ov)) : seed.topics;
  const phases = ov.plan && validateSettings(ov.plan, seed.meta.phases).length === 0 ? layoutPhases(seed.meta.phases, ov.plan) : seed.meta.phases;
  return { ...seed, meta: { ...seed.meta, phases }, order: { ...seed.order, learn, byPhase }, topics };
}

/** The order list a phase uses for a paper (what moving a topic edits). */
export function orderFor(seed: Seed, phase: Phase, paper: 1 | 2): string[] {
  const key = paperKey(paper);
  if (roundOf(phase.id) === 'learn') return seed.order.learn[key];
  return seed.order.byPhase?.[String(phase.id)]?.[key] ?? seed.order.revise[key];
}

/** Returns a new override with one order list replaced. */
export function withOrder(ov: PlanOverride, phase: Phase, paper: 1 | 2, order: string[]): PlanOverride {
  const key = paperKey(paper);
  if (roundOf(phase.id) === 'learn') return { ...ov, learn: { ...ov.learn, [key]: order } };
  const ph = String(phase.id);
  return { ...ov, revise: { ...ov.revise, [ph]: { ...ov.revise?.[ph], [key]: order } } };
}

export interface MoveResult {
  order: string[];
  /** Date the topic will start on after the move. */
  startDate: ISODate;
  /** True when the exact date could not be hit (topics are poured whole into days). */
  approximate: boolean;
}

/** The study day on or after a date (Sundays and rest days are skipped). */
export function studyDayOnOrAfter(date: ISODate, off: OffSet): ISODate {
  let d = date;
  while (!isStudyDay(d, off)) d = addDays(d, 1);
  return d;
}

/**
 * Moves a topic within its phase's order so it starts as close as possible to
 * `target` (preferring the exact day, then the nearest). Phase 4 has no
 * capacity, so its dates spread evenly: the same nearest-position search applies.
 */
export function moveTopic(seed: Seed, phase: Phase, topicId: string, target: ISODate, off: OffSet): MoveResult | null {
  const topic = seed.topics.find((t) => t.id === topicId);
  if (!topic || topic.kind !== 'topic') return null;
  const base = orderFor(seed, phase, topic.paper).filter((id) => id !== topicId);
  const key = paperKey(topic.paper);
  const want = studyDayOnOrAfter(target < phase.start ? phase.start : target, off);

  let best: { order: string[]; start: ISODate; score: number } | null = null;
  for (let i = 0; i <= base.length; i++) {
    const order = [...base.slice(0, i), topicId, ...base.slice(i)];
    const trial: Seed = phase.id <= 1
      ? { ...seed, order: { ...seed.order, learn: { ...seed.order.learn, [key]: order } } }
      : { ...seed, order: { ...seed.order, byPhase: { ...seed.order.byPhase, [String(phase.id)]: { ...(seed.order.byPhase?.[String(phase.id)] ?? seed.order.revise), [key]: order } } } };
    const start = startDateOf(trial, phase, topic.paper, topicId, off);
    if (!start) continue;
    const gap = Math.abs(dayDistance(start, want, phase, off));
    const score = gap * 2 + (start > want ? 1 : 0); // prefer exact, then a little earlier
    if (!best || score < best.score) best = { order, start, score };
    if (start > want && best.score === 0) break;
  }
  return best ? { order: best.order, startDate: best.start, approximate: best.start !== want } : null;
}

function dayDistance(a: ISODate, b: ISODate, phase: Phase, off: OffSet): number {
  const pa = planDayOf(phase.start, a, off) ?? 0;
  const pb = planDayOf(phase.start, b, off) ?? 0;
  return pa - pb;
}

/** Date an item starts on in the given phase (with rest days). */
export function startDateOf(seed: Seed, phase: Phase, paper: 1 | 2, id: string, off: OffSet): ISODate | null {
  const items = phaseItems(seed, phase, paper);
  if (!phase.capacity) {
    const idx = items.findIndex((it) => it.id === id);
    if (idx < 0) return null;
    const per = Math.ceil(items.length / Math.max(1, phase.planDays - 1));
    return addDays(phase.start, Math.floor(idx / per));
  }
  const a = allocate(items, capacityOf(phase, paper), dayTemplate(phase));
  const d = a.startDay.get(id);
  return d ? nthStudyDay(phase.start, d, off) : null;
}

/** Ids moved from their seed position or with edited details (for badges and reset). */
export function movedTopics(seed: Seed, ov: PlanOverride | null | undefined): Set<string> {
  const out = new Set<string>();
  if (!ov) return out;
  const diff = (a: string[] | undefined, b: string[]) => a?.forEach((id, i) => id !== b[i] && out.add(id));
  for (const id of Object.keys(ov.topics ?? {})) out.add(id);
  for (const key of ['paper1', 'paper2'] as const) {
    diff(ov.learn?.[key], seed.order.learn[key]);
    for (const per of Object.values(ov.revise ?? {})) diff(per[key], seed.order.revise[key]);
  }
  return out;
}

/** Reorders one paper's list in a phase: `id` is placed at `toIndex` (position in that paper's order). */
export function reorder(order: string[], id: string, toIndex: number): string[] {
  const rest = order.filter((x) => x !== id);
  const i = Math.max(0, Math.min(rest.length, toIndex));
  return [...rest.slice(0, i), id, ...rest.slice(i)];
}

/** Returns a new override without any edits for one topic (position kept). */
export function withoutTopicEdits(ov: PlanOverride, id: string): PlanOverride {
  const { [id]: _a, ...topics } = ov.topics ?? {};
  const { [id]: _b, ...tags } = ov.tags ?? {};
  return { ...ov, topics, tags };
}

/**
 * After reordering a filtered list (e.g. with completed topics hidden), puts the
 * visible topics back into the full order: hidden ones keep their positions and
 * the visible ones fill the remaining slots in their new sequence.
 */
export function mergeVisibleOrder(full: string[], visibleNewOrder: string[]): string[] {
  const visible = new Set(visibleNewOrder);
  let k = 0;
  return full.map((id) => (visible.has(id) ? visibleNewOrder[k++] : id));
}
