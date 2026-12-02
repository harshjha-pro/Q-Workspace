import { allocate, capacityOf, dayTemplate, phaseItems, roundOf, type Round } from './allocate';
import { nthStudyDay, type OffSet } from './calendar';
import { addDays, formatShort } from './dates';
import { completedOn } from './status';
import type { ISODate, Phase, Progress, Seed } from './types';

/**
 * Due dates per topic from the schedule: the date the plan finishes each round
 * (Learn in Phase 1, R1 in Phase 2, R2 in Phase 3, R3 in Phase 4), with rest
 * days applied. Practice sets get a Learn due date too.
 */

export type DueMap = Map<string, Partial<Record<Round, ISODate>>>;

function finalWeekDates(seed: Seed, phase: Phase, paper: 1 | 2): Map<string, ISODate> {
  // Phase 4 has no engine: R3 is spread evenly over the days before Confidence Day.
  const items = phaseItems(seed, phase, paper);
  const days = Math.max(1, phase.planDays - 1);
  const per = Math.ceil(items.length / days);
  return new Map(items.map((it, i) => [it.id, addDays(phase.start, Math.floor(i / per))]));
}

export function dueDates(seed: Seed, off: OffSet): DueMap {
  const out: DueMap = new Map();
  for (const phase of seed.meta.phases) {
    const round = roundOf(phase.id);
    for (const paper of [1, 2] as const) {
      let dates: Map<string, ISODate>;
      if (!phase.capacity) {
        dates = finalWeekDates(seed, phase, paper);
      } else {
        const items = phaseItems(seed, phase, paper);
        const a = allocate(items, capacityOf(phase, paper), dayTemplate(phase));
        dates = new Map(items.map((it) => [it.id, nthStudyDay(phase.start, a.finishDay.get(it.id) ?? 1, off)]));
      }
      for (const [id, d] of dates) {
        const entry = out.get(id) ?? {};
        entry[round] = d;
        out.set(id, entry);
      }
    }
  }
  return out;
}

export type DueTone = 'done' | 'today' | 'upcoming' | 'overdue';

export interface DueState {
  round: Round;
  date: ISODate | null;
  tone: DueTone;
  /** Short text for a list row, e.g. "Due Wed 9 Dec", "Overdue · Mon 7 Dec", "Learned Wed 2 Dec". */
  label: string;
}

const ROUND_WORD: Record<Round, string> = { learn: 'Learn', r1: 'R1', r2: 'R2', r3: 'R3' };
const ORDER: Round[] = ['learn', 'r1', 'r2', 'r3'];

/**
 * The round that matters for a topic now: the first round not yet done, but
 * never one belonging to a later phase than today's while an earlier one is
 * open. If everything up to today's phase is done, show the next one ahead.
 */
export function dueState(id: string, due: DueMap, p: Progress | undefined, today: ISODate): DueState | null {
  const d = due.get(id);
  if (!d) return null;
  for (const round of ORDER) {
    const date = d[round];
    if (!date) continue;
    const doneOn = completedOn(p, round);
    if (doneOn) continue;
    const tone: DueTone = date < today ? 'overdue' : date === today ? 'today' : 'upcoming';
    const prefix = round === 'learn' ? 'Due' : `${ROUND_WORD[round]} due`;
    const label =
      tone === 'overdue' ? `Overdue · ${prefix.toLowerCase()} ${formatShort(date)}` : tone === 'today' ? `${prefix} today` : `${prefix} ${formatShort(date)}`;
    return { round, date, tone, label };
  }
  // All rounds done.
  const last = [...ORDER].reverse().find((r) => completedOn(p, r));
  const on = last ? completedOn(p, last) : null;
  return { round: last ?? 'learn', date: on, tone: 'done', label: on ? `All rounds done · ${formatShort(on)}` : 'Done' };
}

export interface ScheduledItem {
  id: string;
  name: string;
  paper: 1 | 2;
  hours: number;
  subject: string;
  kind: 'topic' | 'practice';
  start: ISODate;
  finish: ISODate;
  /** Position in its paper's order for this phase (0-based). */
  index: number;
}

/** A phase's items for the given papers in date order (start date, then Paper II before Paper I, then order). */
export function phaseSchedule(seed: Seed, phase: Phase, papers: (1 | 2)[], off: OffSet): ScheduledItem[] {
  const out: ScheduledItem[] = [];
  for (const paper of papers) {
    const items = phaseItems(seed, phase, paper);
    if (!phase.capacity) {
      const per = Math.ceil(items.length / Math.max(1, phase.planDays - 1));
      items.forEach((it, i) => {
        const d = addDays(phase.start, Math.floor(i / per));
        out.push({ ...it, start: d, finish: d, index: i });
      });
      continue;
    }
    const a = allocate(items, capacityOf(phase, paper), dayTemplate(phase));
    items.forEach((it, i) =>
      out.push({
        ...it,
        start: nthStudyDay(phase.start, a.startDay.get(it.id) ?? 1, off),
        finish: nthStudyDay(phase.start, a.finishDay.get(it.id) ?? 1, off),
        index: i,
      }),
    );
  }
  return out.sort((x, y) => (x.start < y.start ? -1 : x.start > y.start ? 1 : y.paper - x.paper || x.index - y.index));
}
