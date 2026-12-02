import { paperKey } from './seed';
import type { PaperKey, Phase, Seed } from './types';

/**
 * Allocation (spec 5.4): walk items in plan order, pouring each item's hours
 * into the paper's daily capacity one plan day after another. The result says
 * on which plan day each item starts and finishes, and is the basis for the
 * week list, today's planned work and the status engine.
 */

export type DayKind = 'study' | 'clinic' | 'closeout' | 'special';

export interface PlanItem {
  id: string;
  name: string;
  paper: 1 | 2;
  /** Hours the plan reserves for this item in this phase (revision hours are weighted). */
  hours: number;
  kind: 'topic' | 'practice';
  group: string;
  subject: string;
}

export interface Pour {
  id: string;
  hours: number;
}

export interface Allocation {
  /** perDay[d-1] = what is poured on plan day d (may run past the phase's plan days). */
  perDay: Pour[][];
  /** cumulative[d] = planned hours finished by the end of plan day d; cumulative[0] = 0. */
  cumulative: number[];
  startDay: Map<string, number>;
  finishDay: Map<string, number>;
  /** Capacity actually used for pouring (stretched if the work does not fit the study days). */
  effectiveCapacity: number;
  totalHours: number;
}

const EPS = 1e-9;

/** Kind of each plan day of a phase (index 0 = plan day 1). */
export function dayTemplate(phase: Phase): DayKind[] {
  const kinds: DayKind[] = Array.from({ length: phase.planDays }, () => 'study');
  for (const d of phase.clinicPlanDays ?? []) if (d >= 1 && d <= phase.planDays) kinds[d - 1] = 'clinic';
  for (const d of phase.closeoutPlanDays ?? []) if (d >= 1 && d <= phase.planDays) kinds[d - 1] = 'closeout';
  for (const k of Object.keys(phase.specialPlanDays ?? {})) {
    const d = Number(k);
    if (d >= 1 && d <= phase.planDays) kinds[d - 1] = 'special';
  }
  return kinds;
}

/** Which round a phase works on: Phase 1 learns, 2–4 revise (R1, R2, R3). */
export type Round = 'learn' | 'r1' | 'r2' | 'r3';
export function roundOf(phaseId: number): Round {
  return phaseId <= 1 ? 'learn' : phaseId === 2 ? 'r1' : phaseId === 3 ? 'r2' : 'r3';
}

/** Items a phase schedules for one paper, in order, with the phase's hours. */
export function phaseItems(seed: Seed, phase: Phase, paper: 1 | 2): PlanItem[] {
  const key: PaperKey = paperKey(paper);
  const byId = new Map(seed.topics.map((t) => [t.id, t]));
  const round = roundOf(phase.id);
  const weight = round === 'learn' ? 1 : (phase.hoursWeight?.[key] ?? 1);
  const order = round === 'learn' ? seed.order.learn[key] : (seed.order.byPhase?.[String(phase.id)]?.[key] ?? seed.order.revise[key]);
  const items: PlanItem[] = order
    .map((id) => byId.get(id))
    .filter((t): t is NonNullable<typeof t> => !!t && t.kind === 'topic')
    .map((t) => ({ id: t.id, name: t.name, paper: t.paper, hours: t.hours * weight, kind: 'topic', group: t.group, subject: t.subject }));
  if (round === 'learn') {
    for (const ps of seed.meta.practiceSets) {
      if (ps.paper === paper) items.push({ id: ps.id, name: ps.name, paper, hours: ps.hours, kind: 'practice', group: 'Practice sets', subject: 'Practice set' });
    }
  }
  return items;
}

export function allocate(items: PlanItem[], capacity: number, template: DayKind[]): Allocation {
  const planDays = template.length;
  const studyIdx = template.map((k, i) => (k === 'study' ? i : -1)).filter((i) => i >= 0);
  const totalHours = items.reduce((s, it) => s + it.hours, 0);
  // "The last topic may overflow slightly": in revision phases (those with clinic, close-out or
  // special days) the weighted hours only just exceed the study days, so each day takes a little
  // more (up to 5%). Otherwise, and beyond that, the plan runs into extra days after the phase's
  // plan days, so hours you add honestly move the finish.
  const tolerance = template.some((k) => k !== 'study') ? 1.05 : 1;
  const fitsWithStretch = studyIdx.length > 0 && totalHours <= studyIdx.length * capacity * tolerance + EPS;
  const effectiveCapacity = fitsWithStretch ? Math.max(capacity, totalHours / studyIdx.length) : capacity;
  const perDay: Pour[][] = Array.from({ length: planDays }, () => []);
  const startDay = new Map<string, number>();
  const finishDay = new Map<string, number>();

  let s = 0; // index into studyIdx
  let room = effectiveCapacity;
  for (const it of items) {
    let left = it.hours;
    while (left > EPS) {
      if (room <= EPS) {
        if (s >= studyIdx.length - 1) {
          // Extra day after the plan days (shown as a buffer day).
          perDay.push([]);
          studyIdx.push(perDay.length - 1);
        }
        s++;
        room = effectiveCapacity;
      }
      const day = studyIdx[s] ?? planDays - 1;
      const h = Math.min(left, room);
      perDay[day].push({ id: it.id, hours: h });
      if (!startDay.has(it.id)) startDay.set(it.id, day + 1);
      finishDay.set(it.id, day + 1);
      left -= h;
      room -= h;
    }
  }

  const cumulative = [0];
  for (let d = 0; d < perDay.length; d++) cumulative.push(cumulative[d] + perDay[d].reduce((a, p) => a + p.hours, 0));
  return { perDay, cumulative, startDay, finishDay, effectiveCapacity, totalHours };
}

/** Hours of an item the plan pours on plan days 1..throughDay. */
export function plannedHoursThrough(a: Allocation, id: string, throughDay: number): number {
  let h = 0;
  for (let d = 0; d < Math.min(throughDay, a.perDay.length); d++) for (const p of a.perDay[d]) if (p.id === id) h += p.hours;
  return h;
}

/** Capacity for a paper in a phase, with a sensible fallback when the phase has none (Phase 4). */
export function capacityOf(phase: Phase, paper: 1 | 2): number {
  return phase.capacity?.[paperKey(paper)] ?? (paper === 1 ? 2 : 3);
}
