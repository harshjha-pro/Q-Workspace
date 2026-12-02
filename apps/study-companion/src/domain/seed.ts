import { isISODate } from './dates';
import type { PaperKey, Seed, TopicRecord } from './types';

export const paperKey = (paper: 1 | 2): PaperKey => (paper === 1 ? 'paper1' : 'paper2');

/** Checks a seed (or an edited plan) for structural problems. Returns a list of messages; empty means valid. */
export function validateSeed(seed: Seed): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(seed.seedVersion) || seed.seedVersion < 1) errors.push('seedVersion must be a positive integer');

  const ids = new Set<string>();
  for (const t of seed.topics) {
    if (ids.has(t.id)) errors.push(`Duplicate topic id ${t.id}`);
    ids.add(t.id);
    if (t.paper !== 1 && t.paper !== 2) errors.push(`${t.id}: paper must be 1 or 2`);
    if (!(t.hours > 0)) errors.push(`${t.id}: hours must be positive`);
    if (!t.subject) errors.push(`${t.id}: subject missing`);
    if (!t.name?.trim()) errors.push(`${t.id}: name missing`);
  }

  for (const kind of ['learn', 'revise'] as const) {
    for (const key of ['paper1', 'paper2'] as const) {
      const list = seed.order[kind][key];
      const seen = new Set<string>();
      for (const id of list) {
        const t = seed.topics.find((x) => x.id === id);
        if (!t) errors.push(`${kind} order ${key}: unknown topic ${id}`);
        else if (paperKey(t.paper) !== key) errors.push(`${kind} order ${key}: ${id} belongs to the other paper`);
        else if (t.kind !== 'topic') errors.push(`${kind} order ${key}: ${id} is a habit`);
        if (seen.has(id)) errors.push(`${kind} order ${key}: ${id} listed twice`);
        seen.add(id);
      }
    }
  }
  // Every scheduled topic must appear in the learn order exactly once.
  for (const t of seed.topics) {
    if (t.kind === 'topic' && !seed.order.learn[paperKey(t.paper)].includes(t.id)) {
      errors.push(`${t.id} is missing from the learn order`);
    }
  }

  let prevEnd: string | null = null;
  for (const p of seed.meta.phases) {
    if (!isISODate(p.start) || !isISODate(p.end)) errors.push(`Phase ${p.id}: invalid dates`);
    else if (p.start > p.end) errors.push(`Phase ${p.id}: start is after end`);
    if (prevEnd && isISODate(p.start) && p.start <= prevEnd) errors.push(`Phase ${p.id}: overlaps the previous phase`);
    prevEnd = p.end;
    if (p.capacity && (!(p.capacity.paper1 > 0) || !(p.capacity.paper2 > 0))) {
      errors.push(`Phase ${p.id}: daily hours must be positive`);
    }
    if (!(p.offDayAllowance >= 0)) errors.push(`Phase ${p.id}: off-day allowance must be 0 or more`);
  }

  const psIds = new Set<string>();
  for (const ps of seed.meta.practiceSets) {
    if (psIds.has(ps.id)) errors.push(`Duplicate practice set id ${ps.id}`);
    psIds.add(ps.id);
    if (!(ps.hours > 0)) errors.push(`${ps.id}: hours must be positive`);
  }
  return errors;
}

/** Topics with their learn / revise positions attached, in seed order. */
export function buildTopicRecords(seed: Seed): TopicRecord[] {
  return seed.topics.map((t) => {
    const key = paperKey(t.paper);
    const li = seed.order.learn[key].indexOf(t.id);
    const ri = seed.order.revise[key].indexOf(t.id);
    return { ...t, learnOrder: li >= 0 ? li + 1 : null, reviseOrder: ri >= 0 ? ri + 1 : null };
  });
}

/** Total syllabus hours per paper (topics and habits; practice sets excluded). */
export function syllabusHours(seed: Seed): Record<PaperKey, number> {
  const out = { paper1: 0, paper2: 0 };
  for (const t of seed.topics) out[paperKey(t.paper)] += t.hours;
  return out;
}
