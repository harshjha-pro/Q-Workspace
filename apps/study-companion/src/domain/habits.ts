import { addDays } from './dates';
import type { ISODate } from './types';

export type HabitKey = 'CA' | 'RECALL' | 'MCQ';

export const HABITS: { key: HabitKey; label: string }[] = [
  { key: 'CA', label: 'Current affairs' },
  { key: 'RECALL', label: 'Evening recall' },
  { key: 'MCQ', label: 'MCQs' },
];

/** Current affairs (P1-20 + P1-21 = 16 h) is credited a share per daily tick until 16 h. */
export const CA_TOTAL_HOURS = 16;
export const CA_HOURS_PER_TICK = 16 / 63;

export function caHours(ticks: number): number {
  return Math.min(CA_TOTAL_HOURS, ticks * CA_HOURS_PER_TICK);
}

/**
 * Days in a row the habit was done, ending today (or yesterday if today is not
 * ticked yet). Rest days marked off neither break nor extend the streak.
 */
export function streak(doneDates: ReadonlySet<ISODate>, today: ISODate, off: ReadonlySet<ISODate> = new Set()): number {
  let d = doneDates.has(today) ? today : addDays(today, -1);
  let n = 0;
  for (let guard = 0; guard < 2000; guard++) {
    if (doneDates.has(d)) n++;
    else if (!off.has(d)) break;
    d = addDays(d, -1);
  }
  return n;
}
