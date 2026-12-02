import { isSunday, nthStudyDay, planDayOf } from './calendar';
import { addDays, diffDays, isISODate } from './dates';
import type { ISODate, PaperKey, Phase } from './types';

/**
 * Plan dates & days (Edit screen): the start date plus, per phase, its study
 * days, buffer (rest-day allowance) and daily hours. Phases are laid out back
 * to back from the start date; the clinic, close-out, mock and repair days are
 * placed by the same rules the seed uses, so the defaults reproduce the seed.
 */

export interface PhaseSetting {
  /** Study days (Mon–Sat) in Phases 1–3; calendar days in the final phase. */
  days: number;
  /** Rest-day allowance (buffer days). */
  buffer: number;
  /** Daily hours per paper (Phases 1–3). */
  capacity?: Record<PaperKey, number>;
}

export interface PlanSettings {
  start: ISODate;
  phases: PhaseSetting[];
}

export function settingsOf(phases: Phase[]): PlanSettings {
  return {
    start: phases[0].start,
    phases: phases.map((p) => ({ days: p.planDays, buffer: p.offDayAllowance, ...(p.capacity ? { capacity: { ...p.capacity } } : {}) })),
  };
}

export function validateSettings(s: PlanSettings, base: Phase[]): string[] {
  const out: string[] = [];
  if (!isISODate(s.start)) out.push('Start date is not valid');
  if (s.phases.length !== base.length) out.push('Phase count does not match the plan');
  s.phases.forEach((p, i) => {
    const name = base[i]?.name ?? `Phase ${i + 1}`;
    const min = base[i]?.capacity ? 5 : 2;
    if (!Number.isInteger(p.days) || p.days < min || p.days > 300) out.push(`${name}: days must be a whole number from ${min} to 300`);
    if (!Number.isInteger(p.buffer) || p.buffer < 0 || p.buffer > 60) out.push(`${name}: buffer must be a whole number from 0 to 60`);
    if (p.capacity) for (const k of ['paper1', 'paper2'] as const) if (!(p.capacity[k] >= 0.25 && p.capacity[k] <= 14)) out.push(`${name}: daily hours must be between 0.25 and 14`);
  });
  return out;
}

/** Daily hours scaled so the same work fits a new number of days (rounded up to a quarter hour). */
export function scaledCapacity(cap: Record<PaperKey, number>, oldDays: number, newDays: number): Record<PaperKey, number> {
  const q = (h: number) => Math.max(0.25, Math.ceil(((h * oldDays) / newDays) * 4 - 1e-9) / 4);
  return { paper1: q(cap.paper1), paper2: q(cap.paper2) };
}

/** Lays the phases out back to back from the start date with the given days and buffers. */
export function layoutPhases(base: Phase[], s: PlanSettings): Phase[] {
  const out: Phase[] = [];
  let start = s.start;
  base.forEach((bp, i) => {
    const set = s.phases[i];
    const p: Phase = { ...bp, start, planDays: set.days, offDayAllowance: set.buffer };
    if (bp.capacity) {
      p.capacity = { ...(set.capacity ?? bp.capacity) };
      // Keep the seed's small gap between the latest finish and the phase end (e.g. a closing weekend).
      const gap = bp.latestFinish ? diffDays(bp.latestFinish, bp.end) : 0;
      p.latestFinish = nthStudyDay(start, set.days + set.buffer);
      p.end = addDays(p.latestFinish, gap);
      placeSpecialDays(bp, p);
    } else {
      p.end = addDays(start, set.days - 1 + set.buffer);
      delete p.latestFinish;
    }
    out.push(p);
    start = addDays(p.end, 1);
  });
  return out;
}

function placeSpecialDays(bp: Phase, p: Phase) {
  if (bp.closeoutPlanDays?.length) {
    const n = Math.min(bp.closeoutPlanDays.length, Math.max(0, p.planDays - 4));
    p.closeoutPlanDays = Array.from({ length: n }, (_, i) => p.planDays - n + 1 + i);
  }
  if (bp.clinicPlanDays?.length) {
    const firstCloseout = p.closeoutPlanDays?.[0] ?? p.planDays + 1;
    const every = bp.clinicPlanDays[0];
    p.clinicPlanDays = [];
    for (let d = every; d < firstCloseout; d += every) p.clinicPlanDays.push(d);
  }
  if (bp.mocks?.length) {
    // Mocks on Sundays: the first a week or more after the phase starts, then weekly.
    let sun = addDays(p.start, 7);
    while (!isSunday(sun)) sun = addDays(sun, 1);
    const mocks: ISODate[] = [];
    for (let k = 0; k < bp.mocks.length; k++) {
      const d = addDays(sun, 7 * k);
      if (d <= addDays(p.start, Math.ceil(p.planDays * 7 / 6) + 7)) mocks.push(d);
    }
    p.mocks = mocks;
    const special: Record<string, string> = {};
    mocks.forEach((m, k) => {
      const day = planDayOf(p.start, addDays(m, 1));
      if (day && day < p.planDays) special[String(day)] = `Mock ${k + 1} analysis`;
    });
    const repairName = Object.values(bp.specialPlanDays ?? {}).find((v) => /repair/i.test(v));
    if (repairName) special[String(p.planDays)] = repairName;
    p.specialPlanDays = special;
  }
}

/** True when settings equal the given phases (nothing to save). */
export function sameSettings(a: PlanSettings, b: PlanSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
