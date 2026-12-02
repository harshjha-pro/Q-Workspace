import { addDays } from './dates';
import { allocate, capacityOf, dayTemplate, phaseItems, plannedHoursThrough, roundOf, type Allocation, type DayKind, type PlanItem, type Round } from './allocate';
import { countStudyDays, nthStudyDay, offStudyDaysIn, previousStudyDay, studyDaysBetween, type OffSet } from './calendar';
import type { ISODate, Phase, Progress, Seed } from './types';

/**
 * Status and buffer (spec 5.3), per paper, for Phases 1–3.
 *
 * Remaining work is measured in plan days using the plan's own allocation:
 * for Phase 1 this is exactly "remaining hours ÷ daily capacity"; in Phases 2
 * and 3 it also counts the clinic, close-out and special days still ahead.
 * Status is judged as of the start of today: work finished before today counts
 * in full; a topic finished today or still in progress counts for the hours the
 * plan had poured into it before today (in-progress capped at 75%).
 */

export type StatusKind = 'AHEAD' | 'ON_TRACK' | 'BEHIND' | 'AT_RISK';
const EPS = 1e-6;
export const IN_PROGRESS_CAP = 0.75;

export function statusFromMargin(margin: number): StatusKind {
  if (margin >= 1) return 'AHEAD';
  if (margin === 0) return 'ON_TRACK';
  if (margin >= -2) return 'BEHIND';
  return 'AT_RISK';
}

const RANK: Record<StatusKind, number> = { AT_RISK: 0, BEHIND: 1, ON_TRACK: 2, AHEAD: 3 };

/** The date an item was completed in a round, or null. */
export function completedOn(p: Progress | undefined, round: Round): ISODate | null {
  if (!p) return null;
  switch (round) {
    case 'learn':
      return p.learnState === 2 ? (p.learnedOn ?? '0000-01-01') : null;
    case 'r1':
      return p.r1On;
    case 'r2':
      return p.r2On;
    case 'r3':
      return p.r3On;
  }
}

export function isDone(p: Progress | undefined, round: Round): boolean {
  return completedOn(p, round) !== null;
}

export interface PaperStatus {
  paper: 1 | 2;
  items: PlanItem[];
  allocation: Allocation;
  creditedHours: number;
  remainingHours: number;
  /** planDays − neededDays: how far through the phase's plan you are, in plan days (fractional). */
  reachedPlanDay: number;
  /** Study days completed in the phase before today. */
  elapsedPlanDays: number;
  neededDays: number;
  projectedFinish: ISODate;
  latestFinish: ISODate;
  slack: number;
  offDaysUsed: number;
  remainingAllowance: number;
  margin: number;
  status: StatusKind;
  /** Planned hours finished by the end of yesterday's plan day. */
  plannedByToday: number;
}

export interface PhaseStatus {
  phase: Phase;
  round: Round;
  papers: Record<1 | 2, PaperStatus>;
  /** The worse of the two papers. */
  worst: PaperStatus;
  status: StatusKind;
  margin: number;
  /** Buffer days left (slack of the worse paper, not below 0). */
  buffer: number;
}

export function latestFinishOf(phase: Phase): ISODate {
  return phase.latestFinish ?? nthStudyDay(phase.start, phase.planDays + phase.offDayAllowance);
}

/** Study days of the phase completed before `today`. */
export function elapsedPlanDays(phase: Phase, today: ISODate, off: OffSet): number {
  if (today <= phase.start) return 0;
  return countStudyDays(phase.start, addDays(today, -1), off);
}

/** Hours credited to an item as of the start of today. */
export function creditFor(item: PlanItem, p: Progress | undefined, round: Round, today: ISODate, a: Allocation, elapsed: number): number {
  const on = completedOn(p, round);
  if (on !== null && on < today) return item.hours;
  const before = plannedHoursThrough(a, item.id, elapsed);
  if (on !== null) return Math.min(before, item.hours);
  if (round === 'learn' && p?.learnState === 1) return Math.min(before, item.hours * IN_PROGRESS_CAP);
  return 0;
}

/**
 * Study days still needed to finish the phase, as of the start of today:
 * the plan days left on the calendar, plus the hours you are behind the plan
 * (or minus the hours ahead) converted at the paper's daily capacity. It never
 * drops below the clinic, close-out and special days still ahead.
 * For Phase 1 this equals the spec's "remaining hours ÷ daily capacity".
 */
export function neededStudyDays(a: Allocation, template: DayKind[], elapsed: number, credited: number): number {
  const N = Math.max(template.length, a.perDay.length);
  const plannedByNow = a.cumulative[Math.min(elapsed, a.cumulative.length - 1)];
  const raw = Math.max(0, N - elapsed) + (plannedByNow - credited) / a.effectiveCapacity;
  const fixedAhead = template.slice(Math.min(elapsed, template.length)).filter((k) => k !== 'study').length;
  const workLeft = a.totalHours - credited > EPS;
  return Math.max(fixedAhead, workLeft ? raw : Math.min(raw, fixedAhead), 0);
}

/**
 * Remaining work is rounded to the nearest whole study day (half a day or more
 * rounds up), so a topic that runs across midnight does not read as a lost day.
 */
export function wholeDays(days: number): number {
  return Math.floor(days + 0.5 + EPS);
}

function projectFrom(start: ISODate, days: number, off: OffSet): ISODate {
  const k = wholeDays(days);
  return k <= 0 ? previousStudyDay(start, off) : nthStudyDay(start, k, off);
}

export function paperStatus(
  seed: Seed,
  phase: Phase,
  paper: 1 | 2,
  progress: ReadonlyMap<string, Progress>,
  off: OffSet,
  today: ISODate,
): PaperStatus {
  const round = roundOf(phase.id);
  const items = phaseItems(seed, phase, paper);
  const template = dayTemplate(phase);
  const allocation = allocate(items, capacityOf(phase, paper), template);
  const elapsed = elapsedPlanDays(phase, today, off);

  let credited = 0;
  for (const it of items) credited += creditFor(it, progress.get(it.id), round, today, allocation, elapsed);
  const neededDays = neededStudyDays(allocation, template, elapsed, credited);
  const reached = Math.max(phase.planDays, allocation.perDay.length) - neededDays;

  const walkStart = today < phase.start ? phase.start : today;
  const projectedFinish = projectFrom(walkStart, neededDays, off);
  const latestFinish = latestFinishOf(phase);
  const slack = studyDaysBetween(projectedFinish, latestFinish, off);
  const offDaysUsed = offStudyDaysIn(phase.start, phase.end, off).length;
  const remainingAllowance = phase.offDayAllowance - offDaysUsed;
  const margin = slack - remainingAllowance;

  return {
    paper,
    items,
    allocation,
    creditedHours: credited,
    remainingHours: Math.max(0, allocation.totalHours - credited),
    reachedPlanDay: reached,
    elapsedPlanDays: elapsed,
    neededDays,
    projectedFinish,
    latestFinish,
    slack,
    offDaysUsed,
    remainingAllowance,
    margin,
    status: statusFromMargin(margin),
    plannedByToday: allocation.cumulative[Math.min(elapsed, allocation.cumulative.length - 1)],
  };
}

/** Status for a phase with an engine (1–3); null for Phase 4, which is a fixed checklist. */
export function phaseStatus(
  seed: Seed,
  phase: Phase,
  progress: ReadonlyMap<string, Progress>,
  off: OffSet,
  today: ISODate,
): PhaseStatus | null {
  if (phase.id >= 4 || !phase.capacity) return null;
  const p2 = paperStatus(seed, phase, 2, progress, off, today);
  const p1 = paperStatus(seed, phase, 1, progress, off, today);
  const worst = p1.margin < p2.margin ? p1 : p2;
  return {
    phase,
    round: roundOf(phase.id),
    papers: { 1: p1, 2: p2 },
    worst,
    status: worst.status,
    margin: worst.margin,
    buffer: Math.max(0, Math.min(p1.slack, p2.slack)),
  };
}

export function worseOf(a: StatusKind, b: StatusKind): StatusKind {
  return RANK[a] <= RANK[b] ? a : b;
}

// ---------- Checkpoints ----------

export interface Gate {
  id: string;
  label: string;
  phaseId: number;
  paper: 1 | 2 | null;
  planDay: number;
  onTrackDate: ISODate;
  latestDate: ISODate;
  projectedDate: ISODate | null;
  done: boolean;
  state: 'done' | 'on_track' | 'in_buffer' | 'late' | 'upcoming';
}

function gateState(done: boolean, projected: ISODate | null, onTrack: ISODate, latest: ISODate): Gate['state'] {
  if (done) return 'done';
  if (!projected) return 'upcoming';
  if (projected <= onTrack) return 'on_track';
  if (projected <= latest) return 'in_buffer';
  return 'late';
}

function makeGate(
  id: string,
  label: string,
  phase: Phase,
  ps: PaperStatus | null,
  itemIds: string[],
  planDay: number,
  progress: ReadonlyMap<string, Progress>,
  off: OffSet,
  today: ISODate,
  active: boolean,
): Gate {
  const round = roundOf(phase.id);
  const done = itemIds.length > 0 && itemIds.every((i) => isDone(progress.get(i), round));
  const onTrackDate = nthStudyDay(phase.start, planDay, off);
  const latestDate = nthStudyDay(phase.start, planDay + phase.offDayAllowance);
  let projectedDate: ISODate | null = null;
  if (active && ps) {
    const walkStart = today < phase.start ? phase.start : today;
    projectedDate = projectFrom(walkStart, Math.max(0, planDay - ps.reachedPlanDay), off);
  }
  return {
    id,
    label,
    phaseId: phase.id,
    paper: ps?.paper ?? null,
    planDay,
    onTrackDate,
    latestDate,
    projectedDate,
    done,
    state: gateState(done, projectedDate, onTrackDate, latestDate),
  };
}

/**
 * Checkpoints: Phase 1 has one gate per Paper II part, all Paper I topics and
 * the practice sets; Phases 2–3 one gate per paper for the round, plus the
 * close-out in Phase 2. Projections are only shown for the current phase.
 */
export function checkpoints(
  seed: Seed,
  phases: Phase[],
  currentPhaseId: number,
  progress: ReadonlyMap<string, Progress>,
  off: OffSet,
  today: ISODate,
): Gate[] {
  const gates: Gate[] = [];
  for (const phase of phases) {
    if (phase.id >= 4 || !phase.capacity) continue;
    const active = phase.id === currentPhaseId;
    const p2 = paperStatus(seed, phase, 2, progress, off, today);
    const p1 = paperStatus(seed, phase, 1, progress, off, today);
    const lastDay = (ps: PaperStatus, ids: string[]) => Math.max(...ids.map((i) => ps.allocation.finishDay.get(i) ?? 0));
    const round = roundOf(phase.id);

    if (round === 'learn') {
      const parts = [...new Set(p2.items.map((i) => i.group))];
      for (const part of parts) {
        const ids = p2.items.filter((i) => i.group === part).map((i) => i.id);
        gates.push(makeGate(`p${phase.id}-P2-${part}`, `Paper II ${part} learned`, phase, p2, ids, lastDay(p2, ids), progress, off, today, active));
      }
      const t1 = p1.items.filter((i) => i.kind === 'topic').map((i) => i.id);
      const ps = p1.items.filter((i) => i.kind === 'practice').map((i) => i.id);
      gates.push(makeGate(`p${phase.id}-P1-topics`, 'Paper I topics learned', phase, p1, t1, lastDay(p1, t1), progress, off, today, active));
      if (ps.length) gates.push(makeGate(`p${phase.id}-P1-ps`, 'Practice sets done', phase, p1, ps, lastDay(p1, ps), progress, off, today, active));
    } else {
      const label = round.toUpperCase();
      for (const ps of [p2, p1]) {
        const ids = ps.items.map((i) => i.id);
        gates.push(
          makeGate(`p${phase.id}-P${ps.paper}-${round}`, `${label} Paper ${ps.paper === 1 ? 'I' : 'II'} done`, phase, ps, ids, lastDay(ps, ids), progress, off, today, active),
        );
      }
      if (phase.closeoutPlanDays?.length) {
        const g = makeGate(`p${phase.id}-closeout`, 'Close-out and exit tests', phase, p1.margin < p2.margin ? p1 : p2, [], phase.planDays, progress, off, today, active);
        gates.push({ ...g, done: today > g.onTrackDate, state: today > g.onTrackDate ? 'done' : g.state });
      }
    }
  }
  return gates.sort((a, b) => (a.onTrackDate < b.onTrackDate ? -1 : a.onTrackDate > b.onTrackDate ? 1 : 0));
}

/** Share of a phase's scheduled hours completed (both papers). */
export function phaseCompletion(seed: Seed, phase: Phase, progress: ReadonlyMap<string, Progress>): { done: number; total: number; items: number } {
  const round = roundOf(phase.id);
  let done = 0;
  let total = 0;
  let items = 0;
  for (const paper of [1, 2] as const) {
    for (const it of phaseItems(seed, phase, paper)) {
      total += it.hours;
      items++;
      if (isDone(progress.get(it.id), round)) done += it.hours;
    }
  }
  return { done, total, items };
}
