import { allocate, capacityOf, dayTemplate, phaseItems } from './allocate';
import { isStudyDay, nthStudyDay, offStudyDaysIn, type OffSet } from './calendar';
import { addDays } from './dates';
import { caHours } from './habits';
import { isDone } from './status';
import type { ISODate, Mark, Progress, Seed } from './types';

/** Progress figures for the Progress tab. All derived from topic progress; nothing stored separately. */

export interface HoursPart {
  done: number;
  total: number;
}

export interface HoursSummary {
  paper1: HoursPart;
  paper2: HoursPart;
  overall: HoursPart;
  topicsLearned: number;
  topicsTotal: number;
}

/**
 * Syllabus hours learned (spec 4.5): topics count when Learned; current
 * affairs (16 h, Paper I) is credited per daily tick. Totals 184 + 220 = 404.
 */
export function hoursSummary(seed: Seed, progress: ReadonlyMap<string, Progress>, caTicks: number): HoursSummary {
  const p1 = { done: 0, total: 0 };
  const p2 = { done: 0, total: 0 };
  let learned = 0;
  let total = 0;
  for (const t of seed.topics) {
    const part = t.paper === 1 ? p1 : p2;
    part.total += t.hours;
    if (t.kind === 'habit') continue;
    total++;
    if (isDone(progress.get(t.id), 'learn')) {
      part.done += t.hours;
      learned++;
    }
  }
  p1.done += caHours(caTicks);
  return {
    paper1: p1,
    paper2: p2,
    overall: { done: p1.done + p2.done, total: p1.total + p2.total },
    topicsLearned: learned,
    topicsTotal: total,
  };
}

export type MarkCounts = Record<Mark, number>;

/** Marks among learned topics; "none" = learned but not yet marked. */
export function markCounts(seed: Seed, progress: ReadonlyMap<string, Progress>): MarkCounts {
  const c: MarkCounts = { green: 0, amber: 0, red: 0, none: 0 };
  for (const t of seed.topics) {
    if (t.kind !== 'topic') continue;
    const p = progress.get(t.id);
    if (p && p.mark !== 'none') c[p.mark]++;
    else if (isDone(p, 'learn')) c.none++;
  }
  return c;
}

export interface GroupBar {
  paper: 1 | 2;
  group: string;
  hoursTotal: number;
  hoursLearned: number;
  topics: number;
  learned: number;
  marks: MarkCounts;
}

/** One bar per Paper II part and Paper I group (or per subject). */
export function groupBars(seed: Seed, progress: ReadonlyMap<string, Progress>, by: 'group' | 'subject' = 'group'): GroupBar[] {
  const map = new Map<string, GroupBar>();
  for (const t of seed.topics) {
    if (t.kind !== 'topic') continue;
    const name = by === 'group' ? t.group : t.subject;
    const key = `${t.paper}|${name}`;
    const g = map.get(key) ?? { paper: t.paper, group: name, hoursTotal: 0, hoursLearned: 0, topics: 0, learned: 0, marks: { green: 0, amber: 0, red: 0, none: 0 } };
    const p = progress.get(t.id);
    g.hoursTotal += t.hours;
    g.topics++;
    if (isDone(p, 'learn')) {
      g.hoursLearned += t.hours;
      g.learned++;
    }
    g.marks[p?.mark ?? 'none']++;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.paper - a.paper);
}

export interface PlanPoint {
  date: ISODate;
  planDay: number;
  planned: number;
  /** Hours learned by the end of this day; null for future days. */
  actual: number | null;
}

/**
 * Plan versus actual for Phase 1 (learning): planned cumulative hours on each
 * plan day (both papers, practice sets included) against hours actually learned.
 * Plan days move with rest days.
 */
export function planVsActual(seed: Seed, progress: ReadonlyMap<string, Progress>, off: OffSet, today: ISODate): PlanPoint[] {
  const phase = seed.meta.phases[0];
  const allocs = ([1, 2] as const).map((paper) => {
    const items = phaseItems(seed, phase, paper);
    return { items, a: allocate(items, capacityOf(phase, paper), dayTemplate(phase)) };
  });
  const learnedOn: { on: ISODate; hours: number }[] = [];
  for (const { items } of allocs)
    for (const it of items) {
      const p = progress.get(it.id);
      if (p?.learnState === 2 && p.learnedOn) learnedOn.push({ on: p.learnedOn, hours: it.hours });
    }

  const points: PlanPoint[] = [];
  for (let d = 1; d <= phase.planDays; d++) {
    const date = nthStudyDay(phase.start, d, off);
    const planned = allocs.reduce((s, x) => s + x.a.cumulative[d], 0);
    const actual = date <= today ? learnedOn.filter((l) => l.on <= date).reduce((s, l) => s + l.hours, 0) : null;
    points.push({ date, planDay: d, planned, actual });
  }
  return points;
}

/**
 * Study days in a row with some recorded work (a topic learned or revised, or
 * a habit ticked), ending today or the last study day. Sundays and rest days
 * neither break nor extend it.
 */
export function studyStreak(activeDates: ReadonlySet<ISODate>, today: ISODate, off: OffSet, planStart: ISODate): number {
  let d = activeDates.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (d >= planStart) {
    if (isStudyDay(d, off)) {
      if (!activeDates.has(d)) break;
      n++;
    } else if (activeDates.has(d)) {
      n++;
    }
    d = addDays(d, -1);
  }
  return n;
}

export function activeDates(progress: Iterable<Progress>, habitDates: Iterable<ISODate>): Set<ISODate> {
  const s = new Set<ISODate>(habitDates);
  for (const p of progress) for (const d of [p.learnedOn, p.r1On, p.r2On, p.r3On, p.flowOn, p.voiceOn]) if (d) s.add(d);
  return s;
}

export function offDaysUsed(seed: Seed, off: OffSet): { phaseId: number; name: string; used: number; allowance: number }[] {
  return seed.meta.phases.map((p) => ({ phaseId: p.id, name: p.name, used: offStudyDaysIn(p.start, p.end, off).length, allowance: p.offDayAllowance }));
}

/** RED topics first, then AMBER, in revise order (Paper II first). */
export function weakTopics(seed: Seed, progress: ReadonlyMap<string, Progress>): { id: string; mark: 'red' | 'amber' }[] {
  const out: { id: string; mark: 'red' | 'amber' }[] = [];
  for (const m of ['red', 'amber'] as const)
    for (const key of ['paper2', 'paper1'] as const) for (const id of seed.order.revise[key]) if (progress.get(id)?.mark === m) out.push({ id, mark: m });
  return out;
}

export interface CountPart {
  done: number;
  total: number;
}

/** Topics learned per paper and overall (scheduled topics only; the two current-affairs habits are not counted). */
export function topicSummary(seed: Seed, progress: ReadonlyMap<string, Progress>): Record<'paper1' | 'paper2' | 'overall', CountPart> {
  const out = { paper1: { done: 0, total: 0 }, paper2: { done: 0, total: 0 }, overall: { done: 0, total: 0 } };
  for (const t of seed.topics) {
    if (t.kind !== 'topic') continue;
    const part = t.paper === 1 ? out.paper1 : out.paper2;
    part.total++;
    out.overall.total++;
    if (isDone(progress.get(t.id), 'learn')) {
      part.done++;
      out.overall.done++;
    }
  }
  return out;
}

/** Revision ticks done across R1, R2 and R3 (out of 3 × topics). */
export function revisionsDone(seed: Seed, progress: ReadonlyMap<string, Progress>): CountPart {
  let done = 0;
  let total = 0;
  for (const t of seed.topics) {
    if (t.kind !== 'topic') continue;
    total += 3;
    const p = progress.get(t.id);
    done += [p?.r1On, p?.r2On, p?.r3On].filter(Boolean).length;
  }
  return { done, total };
}

/**
 * Plan versus actual for Phase 1, in topics: how many topics the plan has
 * finished by each plan day against how many were actually learned by then.
 * Practice sets are left out. Plan days move with rest days.
 */
export function planVsActualTopics(seed: Seed, progress: ReadonlyMap<string, Progress>, off: OffSet, today: ISODate): PlanPoint[] {
  const phase = seed.meta.phases[0];
  const finishes: number[] = [];
  const learnedOn: ISODate[] = [];
  for (const paper of [1, 2] as const) {
    const items = phaseItems(seed, phase, paper).filter((i) => i.kind === 'topic');
    const a = allocate(phaseItems(seed, phase, paper), capacityOf(phase, paper), dayTemplate(phase));
    for (const it of items) {
      finishes.push(a.finishDay.get(it.id) ?? phase.planDays);
      const p = progress.get(it.id);
      if (p?.learnState === 2 && p.learnedOn) learnedOn.push(p.learnedOn);
    }
  }
  const points: PlanPoint[] = [];
  for (let d = 1; d <= phase.planDays; d++) {
    const date = nthStudyDay(phase.start, d, off);
    points.push({
      date,
      planDay: d,
      planned: finishes.filter((f) => f <= d).length,
      actual: date <= today ? learnedOn.filter((l) => l <= date).length : null,
    });
  }
  return points;
}
