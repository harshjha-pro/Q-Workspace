import { addDays, dayOfWeek } from './dates';
import type { ISODate, Phase } from './types';

/**
 * Calendar model (spec 5.1): study days are Monday–Saturday that are not
 * marked off; Sunday is test day. All functions take the off days as a Set of
 * ISO dates and never touch the clock.
 */

export type OffSet = ReadonlySet<ISODate>;
const NONE: OffSet = new Set();

export const isSunday = (d: ISODate) => dayOfWeek(d) === 0;

export function isStudyDay(d: ISODate, off: OffSet = NONE): boolean {
  return !isSunday(d) && !off.has(d);
}

/** The phase a date falls in; before the plan → first phase, after → last phase. */
export function phaseForDate(date: ISODate, phases: Phase[]): Phase {
  for (const p of phases) if (date >= p.start && date <= p.end) return p;
  return date < phases[0].start ? phases[0] : phases[phases.length - 1];
}

/** Number of study days in [from, to] (0 if to < from). */
export function countStudyDays(from: ISODate, to: ISODate, off: OffSet = NONE): number {
  let n = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) if (isStudyDay(d, off)) n++;
  return n;
}

/**
 * Plan Day number for a date = study days from the phase start up to and
 * including the date. Returns null when the date itself is not a study day.
 */
export function planDayOf(phaseStart: ISODate, date: ISODate, off: OffSet = NONE): number | null {
  if (date < phaseStart || !isStudyDay(date, off)) return null;
  return countStudyDays(phaseStart, date, off);
}

/** Date of the n-th study day (n ≥ 1) counting from `from` inclusive. */
export function nthStudyDay(from: ISODate, n: number, off: OffSet = NONE): ISODate {
  if (n < 1) throw new Error('n must be at least 1');
  let d = from;
  let k = 0;
  for (;;) {
    if (isStudyDay(d, off)) {
      k++;
      if (k === n) return d;
    }
    d = addDays(d, 1);
  }
}

/** The last study day strictly before the date. */
export function previousStudyDay(date: ISODate, off: OffSet = NONE): ISODate {
  let d = addDays(date, -1);
  while (!isStudyDay(d, off)) d = addDays(d, -1);
  return d;
}

/**
 * Signed number of study days from a to b: count of study days in (a, b]
 * when b ≥ a, otherwise minus the count in (b, a].
 */
export function studyDaysBetween(a: ISODate, b: ISODate, off: OffSet = NONE): number {
  if (b >= a) return countStudyDays(addDays(a, 1), b, off);
  return -countStudyDays(addDays(b, 1), a, off);
}

/** Off days that fall on Mon–Sat inside [from, to]. A Sunday off only moves the test. */
export function offStudyDaysIn(from: ISODate, to: ISODate, off: OffSet): ISODate[] {
  return [...off].filter((d) => d >= from && d <= to && !isSunday(d)).sort();
}

/** The Sunday test moves to the next day that is not marked off when its Sunday is off. */
export function testDateForSunday(sunday: ISODate, off: OffSet = NONE): ISODate {
  let d = sunday;
  while (off.has(d)) d = addDays(d, 1);
  return d;
}

/** Sundays from the first on/after `from` up to `to`, numbered 1, 2, … */
export function sundaysBetween(from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  let d = from;
  while (!isSunday(d)) d = addDays(d, 1);
  for (; d <= to; d = addDays(d, 7)) out.push(d);
  return out;
}
