import { allocate, capacityOf, dayTemplate, phaseItems, plannedHoursThrough, roundOf, type DayKind, type PlanItem, type Round } from './allocate';
import { isSunday, nthStudyDay, planDayOf, type OffSet } from './calendar';
import { addDays, diffDays, formatShort, startOfWeek } from './dates';
import { completedOn, elapsedPlanDays } from './status';
import type { ISODate, Phase, Progress, Seed } from './types';

// ---------- What kind of day is it? ----------

export type DayType = 'before' | 'study' | 'buffer' | 'sunday' | 'off' | 'mock' | 'final' | 'after';

export interface DayInfo {
  date: ISODate;
  phase: Phase;
  type: DayType;
  /** Plan Day number (study days only), or day of the final week in Phase 4. */
  planDay: number | null;
  planDays: number;
  /** Kind of plan day from the phase template (clinic, close-out, special…). */
  dayKind: DayKind | null;
  specialName: string | null;
  label: string;
}

export function phaseIndexOf(phases: Phase[], date: ISODate): number {
  const i = phases.findIndex((p) => date >= p.start && date <= p.end);
  return i;
}

export function dayInfo(phases: Phase[], date: ISODate, off: OffSet): DayInfo {
  const first = phases[0];
  const last = phases[phases.length - 1];
  const base = { date, specialName: null as string | null, dayKind: null as DayKind | null };
  if (date < first.start) {
    return { ...base, phase: first, type: 'before', planDay: null, planDays: first.planDays, label: `Starts ${formatShort(first.start)}` };
  }
  if (date > last.end) {
    return { ...base, phase: last, type: 'after', planDay: null, planDays: last.planDays, label: 'Plan complete' };
  }
  const phase = phases[phaseIndexOf(phases, date)];
  const mock = phase.mocks?.includes(date);
  if (off.has(date)) return { ...base, phase, type: 'off', planDay: null, planDays: phase.planDays, label: 'Rest day' };
  if (mock) return { ...base, phase, type: 'mock', planDay: null, planDays: phase.planDays, label: 'Mock day' };

  if (phase.id >= 4 || !phase.capacity) {
    const n = diffDays(phase.start, date) + 1;
    return { ...base, phase, type: 'final', planDay: n, planDays: phase.planDays, label: n === phase.planDays ? 'Confidence Day' : `Final week · Day ${n} of ${phase.planDays}` };
  }
  if (isSunday(date)) return { ...base, phase, type: 'sunday', planDay: null, planDays: phase.planDays, label: 'Sunday' };

  const n = planDayOf(phase.start, date, off)!;
  if (n > phase.planDays) return { ...base, phase, type: 'buffer', planDay: n, planDays: phase.planDays, label: 'Buffer day' };
  const kind = dayTemplate(phase)[n - 1];
  const special = phase.specialPlanDays?.[String(n)] ?? null;
  return {
    ...base,
    phase,
    type: 'study',
    planDay: n,
    planDays: phase.planDays,
    dayKind: kind,
    specialName: kind === 'clinic' ? 'Saturday clinic' : kind === 'closeout' ? 'Close-out day' : special,
    label: `Plan Day ${n} of ${phase.planDays}`,
  };
}

// ---------- Today's list ----------

export type ItemState = 'todo' | 'progress' | 'done';

export interface TodayItem {
  item: PlanItem;
  state: ItemState;
  /** Hours this item still needs (for the list's hour figure). */
  hours: number;
}

export interface PaperToday {
  paper: 1 | 2;
  round: Round;
  /** Phase 2+: Phase 1 topics still not learned, kept at the top until learned. */
  rollover: TodayItem[];
  items: TodayItem[];
  capacity: number;
}

function stateOf(p: Progress | undefined, round: Round): ItemState {
  if (completedOn(p, round)) return 'done';
  if (round === 'learn' && p?.learnState === 1) return 'progress';
  return 'todo';
}

/**
 * Unfinished items in plan order, filled up to the day's capacity (spec 5.4).
 * The first item is always shown; the last may overflow. Items completed
 * today stay in the list (ticked) so it does not jump around while you work.
 */
export function todayList(
  seed: Seed,
  phase: Phase,
  paper: 1 | 2,
  progress: ReadonlyMap<string, Progress>,
  today: ISODate,
  off: OffSet,
): PaperToday {
  const round = roundOf(phase.id);
  const capacity = capacityOf(phase, paper);
  const learnedFirst = round !== 'learn';
  const items = phaseItems(seed, phase, paper);
  const a = allocate(items, capacity, dayTemplate(phase));
  const elapsed = elapsedPlanDays(phase, today, off);

  const rollover: TodayItem[] = [];
  if (learnedFirst) {
    for (const it of phaseItems(seed, { ...phase, id: 1 }, paper)) {
      if (it.kind !== 'topic') continue;
      const p = progress.get(it.id);
      const on = completedOn(p, 'learn');
      if (!on || on >= today) rollover.push({ item: it, state: on ? 'done' : stateOf(p, 'learn'), hours: it.hours });
    }
  }

  const out: TodayItem[] = [];
  let used = 0;
  for (const it of items) {
    const p = progress.get(it.id);
    const on = completedOn(p, round);
    if (on && on < today) continue; // finished on an earlier day
    if (learnedFirst && completedOn(p, 'learn') === null) continue; // revision only for learned topics
    if (out.length > 0 && used >= capacity - 1e-6) break;
    const credit = stateOf(p, round) === 'todo' ? 0 : Math.min(plannedHoursThrough(a, it.id, elapsed), it.hours * 0.75);
    const need = Math.max(0, it.hours - credit);
    out.push({ item: it, state: stateOf(p, round), hours: need });
    used += need;
  }
  return { paper, round, rollover, items: out, capacity };
}

/** Items the plan pours into the clinic's block (since the previous clinic) that are marked RED. */
export function clinicTopics(seed: Seed, phase: Phase, planDay: number, progress: ReadonlyMap<string, Progress>): PlanItem[] {
  const clinics = phase.clinicPlanDays ?? [];
  const prev = Math.max(0, ...clinics.filter((d) => d < planDay));
  const out: PlanItem[] = [];
  for (const paper of [2, 1] as const) {
    const items = phaseItems(seed, phase, paper);
    const a = allocate(items, capacityOf(phase, paper), dayTemplate(phase));
    for (const it of items) {
      const s = a.startDay.get(it.id) ?? 0;
      if (s > prev && s < planDay && progress.get(it.id)?.mark === 'red') out.push(it);
    }
  }
  return out;
}

/** Close-out / repair days: RED topics first, then AMBER (learned topics only). */
export function weakTopicsForCloseout(seed: Seed, progress: ReadonlyMap<string, Progress>): { red: string[]; amber: string[] } {
  const red: string[] = [];
  const amber: string[] = [];
  for (const key of ['paper2', 'paper1'] as const) {
    for (const id of seed.order.revise[key]) {
      const p = progress.get(id);
      if (p?.mark === 'red') red.push(id);
      else if (p?.mark === 'amber') amber.push(id);
    }
  }
  return { red, amber };
}

/** Phase 4: spread the remaining R3 items evenly over the days left before Confidence Day. */
export function finalWeekList(seed: Seed, phase: Phase, paper: 1 | 2, progress: ReadonlyMap<string, Progress>, today: ISODate): TodayItem[] {
  const items = phaseItems(seed, phase, paper);
  const dayNo = diffDays(phase.start, today) + 1;
  const daysLeft = Math.max(1, phase.planDays - 1 - dayNo + 1); // last day is Confidence Day
  const doneToday = items.filter((i) => progress.get(i.id)?.r3On === today);
  const open = items.filter((i) => !progress.get(i.id)?.r3On);
  const take = Math.ceil((open.length + doneToday.length) / daysLeft);
  return [...doneToday, ...open.slice(0, Math.max(0, take - doneToday.length))].map((it) => ({
    item: it,
    state: progress.get(it.id)?.r3On ? 'done' : 'todo',
    hours: it.hours,
  }));
}

// ---------- Week list (Plan tab) ----------

export interface DayPour {
  id: string;
  name: string;
  hours: number;
  /** This is the plan day the item finishes. */
  finishes: boolean;
  /** The item started on an earlier day. */
  continued: boolean;
}

export interface WeekDay {
  date: ISODate;
  info: DayInfo;
  pours: Record<1 | 2, DayPour[]>;
}

export interface WeekView {
  /** First day of the period (Monday for a week, the 1st for a month). */
  monday: ISODate;
  days: WeekDay[];
  plannedHours: Record<1 | 2, number>;
  doneHours: Record<1 | 2, number>;
}

export function weekView(seed: Seed, monday: ISODate, off: OffSet, progress: ReadonlyMap<string, Progress>): WeekView {
  return rangeView(seed, monday, 7, off, progress);
}

/** Calendar month starting on the 1st (Monthly tab). */
export function monthView(seed: Seed, firstOfMonth: ISODate, off: OffSet, progress: ReadonlyMap<string, Progress>): WeekView {
  return rangeView(seed, firstOfMonth, daysInMonth(firstOfMonth), off, progress);
}

/** Plan content for `days` consecutive days from `start` (a week or a month). */
export function rangeView(seed: Seed, start: ISODate, length: number, off: OffSet, progress: ReadonlyMap<string, Progress>): WeekView {
  const monday = start;
  const phases = seed.meta.phases;
  const cache = new Map<string, ReturnType<typeof allocate> & { items: PlanItem[] }>();
  const allocFor = (phase: Phase, paper: 1 | 2) => {
    const k = `${phase.id}-${paper}`;
    if (!cache.has(k)) {
      const items = phaseItems(seed, phase, paper);
      cache.set(k, { ...allocate(items, capacityOf(phase, paper), dayTemplate(phase)), items });
    }
    return cache.get(k)!;
  };

  const plannedHours = { 1: 0, 2: 0 };
  const doneHours = { 1: 0, 2: 0 };
  const days: WeekDay[] = [];
  for (let i = 0; i < length; i++) {
    const date = addDays(monday, i);
    const info = dayInfo(phases, date, off);
    const pours: Record<1 | 2, DayPour[]> = { 1: [], 2: [] };
    if (info.type === 'study' && info.planDay && info.phase.capacity) {
      const round = roundOf(info.phase.id);
      for (const paper of [1, 2] as const) {
        const a = allocFor(info.phase, paper);
        const names = new Map(a.items.map((it) => [it.id, it.name]));
        for (const p of a.perDay[info.planDay - 1] ?? []) {
          pours[paper].push({
            id: p.id,
            name: names.get(p.id) ?? p.id,
            hours: p.hours,
            finishes: a.finishDay.get(p.id) === info.planDay,
            continued: (a.startDay.get(p.id) ?? 0) < info.planDay,
          });
          plannedHours[paper] += p.hours;
          if (completedOn(progress.get(p.id), round)) doneHours[paper] += p.hours;
        }
      }
    }
    days.push({ date, info, pours });
  }
  return { monday, days, plannedHours, doneHours };
}

export function weekOf(date: ISODate): ISODate {
  return startOfWeek(date);
}

/** Mondays of every week that touches the plan. */
export function planWeeks(phases: Phase[]): ISODate[] {
  const out: ISODate[] = [];
  for (let m = startOfWeek(phases[0].start); m <= phases[phases.length - 1].end; m = addDays(m, 7)) out.push(m);
  return out;
}


/** Planned date of a topic's next revision round (R1 in Phase 2, R2 in Phase 3, R3 in Phase 4). */
export function nextRevision(seed: Seed, topicId: string, p: Progress | undefined, off: OffSet): { round: Round; date: ISODate } | null {
  const rounds: [Round, number][] = [['r1', 2], ['r2', 3], ['r3', 4]];
  for (const [round, phaseId] of rounds) {
    if (completedOn(p, round)) continue;
    const phase = seed.meta.phases.find((ph) => ph.id === phaseId);
    if (!phase) return null;
    const topic = seed.topics.find((t) => t.id === topicId);
    if (!topic || topic.kind !== 'topic') return null;
    if (!phase.capacity) return { round, date: phase.start };
    const items = phaseItems(seed, phase, topic.paper);
    const a = allocate(items, capacityOf(phase, topic.paper), dayTemplate(phase));
    const d = a.startDay.get(topicId);
    return d ? { round, date: nthStudyDay(phase.start, d, off) } : null;
  }
  return null;
}

export interface WeekTopic {
  id: string;
  name: string;
  paper: 1 | 2;
  /** Hours the plan gives this topic in this week. */
  hours: number;
  /** Started in an earlier week. */
  fromEarlier: boolean;
  /** Not finished by the end of this week. */
  continues: boolean;
  /** First and last date the plan works on it within this period. */
  first: ISODate;
  last: ISODate;
}

export interface WeekSummary {
  topics: Record<1 | 2, WeekTopic[]>;
  mocks: number;
  restDays: number;
  clinics: number;
  closeoutDays: number;
  specialDays: string[];
  studyDays: number;
  finalWeek: boolean;
}

/** The week's topics as one list per paper (no per-day split), plus the week's events. */
export function weekSummary(w: WeekView): WeekSummary {
  const topics: Record<1 | 2, WeekTopic[]> = { 1: [], 2: [] };
  const s: WeekSummary = { topics, mocks: 0, restDays: 0, clinics: 0, closeoutDays: 0, specialDays: [], studyDays: 0, finalWeek: false };
  for (const d of w.days) {
    if (d.info.type === 'mock') s.mocks++;
    if (d.info.type === 'off') s.restDays++;
    if (d.info.type === 'final') s.finalWeek = true;
    if (d.info.type === 'study') s.studyDays++;
    if (d.info.dayKind === 'clinic') s.clinics++;
    if (d.info.dayKind === 'closeout') s.closeoutDays++;
    if (d.info.dayKind === 'special' && d.info.specialName) s.specialDays.push(d.info.specialName);
    for (const paper of [1, 2] as const) {
      for (const p of d.pours[paper]) {
        const list = topics[paper];
        const existing = list.find((x) => x.id === p.id);
        if (existing) {
          existing.hours += p.hours;
          existing.continues = !p.finishes;
          existing.last = d.date;
        } else {
          list.push({ id: p.id, name: p.name, paper, hours: p.hours, fromEarlier: p.continued, continues: !p.finishes, first: d.date, last: d.date });
        }
      }
    }
  }
  return s;
}

/** First day of each calendar month that touches the plan. */
export function planMonths(phases: Phase[]): ISODate[] {
  const out: ISODate[] = [];
  let m = monthOf(phases[0].start);
  const end = phases[phases.length - 1].end;
  while (m <= end) {
    out.push(m);
    m = addDays(m, daysInMonth(m));
  }
  return out;
}

export function monthOf(date: ISODate): ISODate {
  return `${date.slice(0, 7)}-01`;
}

export function daysInMonth(firstOfMonth: ISODate): number {
  const y = Number(firstOfMonth.slice(0, 4));
  const m = Number(firstOfMonth.slice(5, 7));
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * The round that counts as "completed" for a topic today: Learn in Phase 1,
 * R1 in Phase 2, R2 in Phase 3, R3 in the final week (and Learn before the plan).
 */
export function currentRound(phases: Phase[], today: ISODate): Round {
  const i = phases.findIndex((p) => today >= p.start && today <= p.end);
  const phase = i >= 0 ? phases[i] : today < phases[0].start ? phases[0] : phases[phases.length - 1];
  return roundOf(phase.id);
}

/** True when the topic is done for the given round (used by "Hide completed"; nothing is removed). */
export function isCompleted(p: Progress | undefined, round: Round): boolean {
  return completedOn(p, round) !== null;
}
