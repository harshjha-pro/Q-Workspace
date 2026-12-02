import type { ISODate, Phase } from './types';

/** The phase a date falls in; before the plan → first phase, after → last phase. */
export function phaseForDate(date: ISODate, phases: Phase[]): Phase {
  for (const p of phases) if (date >= p.start && date <= p.end) return p;
  return date < phases[0].start ? phases[0] : phases[phases.length - 1];
}
