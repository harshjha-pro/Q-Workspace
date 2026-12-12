import { describe, expect, it } from 'vitest';
import seedJson from '../src/seed/topics.seed.json';
import { nthStudyDay } from '../src/domain/calendar';
import { emptyProgress, setLearnState } from '../src/domain/progress';
import { activeDates, groupBars, hoursSummary, markCounts, planVsActual, studyStreak, weakTopics } from '../src/domain/progressStats';
import { dueDates, dueState } from '../src/domain/schedule';
import { buildTopicRecords } from '../src/domain/seed';
import { DEFAULT_FILTER, filterTopics } from '../src/domain/topicList';
import type { Progress, Seed } from '../src/domain/types';

const seed = seedJson as Seed;
const none = new Set<string>();
const learned = (id: string, on: string, extra: Partial<Progress> = {}): [string, Progress] => [id, { ...setLearnState(emptyProgress(id), 2, on), ...extra }];

describe('due dates from the schedule', () => {
  const due = dueDates(seed, none);
  it('Learn due = plan finish day of the topic', () => {
    expect(due.get('P2-1')?.learn).toBe('2026-12-03'); // 6 h at 3.5/day → day 2
    expect(due.get('P2-2')?.learn).toBe('2026-12-05'); // day 4
    expect(due.get('P2-49')?.learn).toBe('2027-02-12');
    expect(due.get('PS-7')?.learn).toBe('2027-02-12');
  });
  it('every scheduled topic has Learn, R1, R2 and R3 due dates in order', () => {
    for (const t of seed.topics.filter((x) => x.kind === 'topic')) {
      const d = due.get(t.id)!;
      expect(d.learn && d.r1 && d.r2 && d.r3).toBeTruthy();
      expect(d.learn! < d.r1! && d.r1! < d.r2! && d.r2! < d.r3!).toBe(true);
    }
  });
  it('habits have no due date', () => expect(due.get('P1-20')).toBeUndefined());
  it('rest days push due dates', () => {
    const moved = dueDates(seed, new Set(['2026-12-03']));
    expect(moved.get('P2-1')?.learn).toBe('2026-12-04');
  });
  it('labels upcoming, today, overdue and next round once learned', () => {
    expect(dueState('P2-2', due, undefined, '2026-12-02')).toMatchObject({ tone: 'upcoming', label: 'Due Sat 5 Dec' });
    expect(dueState('P2-2', due, undefined, '2026-12-05')).toMatchObject({ tone: 'today', label: 'Due today' });
    expect(dueState('P2-2', due, undefined, '2026-12-07')).toMatchObject({ tone: 'overdue', label: 'Overdue · due Sat 5 Dec' });
    const p = new Map([learned('P2-2', '2026-12-05')]);
    expect(dueState('P2-2', due, p.get('P2-2'), '2026-12-07')).toMatchObject({ round: 'r1', tone: 'upcoming' });
  });
  it('topic list sorts by due date and filters overdue', () => {
    const topics = buildTopicRecords(seed);
    const prog = new Map<string, Progress>();
    const byDue = filterTopics(topics, prog, { ...DEFAULT_FILTER, sort: 'due' }, { due, today: '2026-12-02' });
    expect(byDue.slice(0, 2).map((t) => t.id).sort()).toEqual(['P1-1', 'P2-1']);
    const overdue = filterTopics(topics, prog, { ...DEFAULT_FILTER, status: ['overdue'] }, { due, today: '2026-12-08' });
    expect(overdue.map((t) => t.id)).toContain('P2-1');
    expect(overdue.map((t) => t.id)).not.toContain('P2-49');
  });
});

describe('progress stats follow topic progress', () => {
  const prog = new Map([learned('P2-3', '2026-12-02', { mark: 'red' }), learned('P1-1', '2026-12-03', { mark: 'green' }), learned('P2-1', '2026-12-03')]);
  it('hours: 404 total; learned topic hours plus current-affairs ticks', () => {
    const h = hoursSummary(seed, prog, 0);
    expect(h.overall.total).toBe(404);
    expect(h.paper2.done).toBe(14);
    expect(h.paper1.done).toBe(4);
    expect(h.topicsLearned).toBe(3);
    expect(h.topicsTotal).toBe(76);
    expect(hoursSummary(seed, prog, 63).paper1.done).toBeCloseTo(20);
  });
  it('mark counts and weak topics', () => {
    expect(markCounts(seed, prog)).toEqual({ green: 1, amber: 0, red: 1, none: 1 });
    expect(weakTopics(seed, prog)).toEqual([{ id: 'P2-3', mark: 'red' }]);
  });
  it('group and subject bars', () => {
    const part1 = groupBars(seed, prog).find((g) => g.paper === 2 && g.group === 'Part I')!;
    expect(part1.learned).toBe(2);
    expect(part1.hoursLearned).toBe(14);
    const acc = groupBars(seed, prog, 'subject').find((g) => g.group === 'Accounting')!;
    expect(acc.learned).toBe(2);
  });
  it('plan vs actual: planned curve to 409 h, actual by learned date', () => {
    const pts = planVsActual(seed, prog, none, '2026-12-03');
    expect(pts).toHaveLength(63);
    expect(pts[0]).toMatchObject({ date: '2026-12-02', planned: 6.5, actual: 8 });
    expect(pts[1].actual).toBe(18);
    expect(pts[2].actual).toBeNull();
    expect(pts[62].planned).toBeCloseTo(409);
  });
  it('streak counts study days with work, skipping Sundays and rest days', () => {
    const days = activeDates(prog.values(), ['2026-12-04', '2026-12-05', '2026-12-07']);
    expect(studyStreak(days, '2026-12-07', none, '2026-12-02')).toBe(5);
    expect(studyStreak(days, '2026-12-09', none, '2026-12-02')).toBe(0);
    expect(studyStreak(days, '2026-12-09', new Set(['2026-12-08']), '2026-12-02')).toBe(5);
  });
  it('a learned topic drops out of overdue (sync with Today ticks)', () => {
    const due = dueDates(seed, none);
    expect(dueState('P2-1', due, prog.get('P2-1'), '2026-12-08')?.tone).toBe('upcoming');
    expect(nthStudyDay('2026-12-02', 2)).toBe('2026-12-03');
  });
});

import { groupBySubject, subjectCategories } from '../src/domain/topicList';
import { weekSummary, weekView } from '../src/domain/today';

describe('subject categories', () => {
  const topics = buildTopicRecords(seed);
  it('lists Paper II subjects first, in plan order, with counts', () => {
    const cats = subjectCategories(topics);
    expect(cats[0]).toEqual({ subject: 'Accounting', paper: 2, count: 15 });
    expect(cats.map((c) => c.subject)).toContain('History');
    expect(cats.reduce((n, c) => n + c.count, 0)).toBe(78);
    const p1 = cats.filter((c) => c.paper === 1).map((c) => c.subject);
    expect(p1[0]).toBe('History'); // P1-1 is first in the learn order
  });
  it('filters by subject and groups a list into sections', () => {
    const acc = filterTopics(topics, new Map(), { ...DEFAULT_FILTER, subject: 'Accounting' });
    expect(acc).toHaveLength(15);
    const groups = groupBySubject(filterTopics(topics, new Map(), DEFAULT_FILTER), topics);
    expect(groups[0].subject).toBe('Accounting');
    expect(groups[0].topics[0].id).toBe('P2-1');
    expect(groups.reduce((n, g) => n + g.topics.length, 0)).toBe(78);
  });
});

describe('week topics without dates', () => {
  it('week 1 lists each topic once with its hours this week', () => {
    const s = weekSummary(weekView(seed, '2026-11-30', none, new Map()));
    expect(s.topics[1].map((t) => [t.id, t.hours, t.continues])).toEqual([
      ['P1-1', 4, false],
      ['P1-14', 8, true],
    ]);
    expect(s.topics[2][0]).toMatchObject({ id: 'P2-1', hours: 6, fromEarlier: false, continues: false });
    expect(s.studyDays).toBe(4);
  });
  it('week 2 marks a topic carried over from week 1', () => {
    const s = weekSummary(weekView(seed, '2026-12-07', none, new Map()));
    expect(s.topics[1][0]).toMatchObject({ id: 'P1-14', hours: 2, fromEarlier: true, continues: false });
  });
});

import { daysInMonth, monthOf, monthView, planMonths } from '../src/domain/today';
import { formatMonth } from '../src/domain/dates';

describe('monthly view', () => {
  it('lists the plan months December to May', () => {
    expect(planMonths(seed.meta.phases)).toEqual(['2026-12-01', '2027-01-01', '2027-02-01', '2027-03-01', '2027-04-01', '2027-05-01']);
    expect(monthOf('2027-02-14')).toBe('2027-02-01');
    expect(daysInMonth('2027-02-01')).toBe(28);
    expect(formatMonth('2026-12-01')).toBe('December 2026');
  });
  it('December holds 26 study days of Phase 1 work', () => {
    const v = monthView(seed, '2026-12-01', none, new Map());
    const s = weekSummary(v);
    expect(s.studyDays).toBe(26); // 2–31 Dec, Mon–Sat
    expect(v.plannedHours[2]).toBeCloseTo(26 * 3.5);
    expect(v.plannedHours[1]).toBeCloseTo(26 * 3);
    expect(s.topics[2][0]).toMatchObject({ id: 'P2-1', fromEarlier: false });
    expect(s.topics[2].at(-1)!.continues).toBe(true);
  });
  it('January continues a topic from December', () => {
    const s = weekSummary(monthView(seed, '2027-01-01', none, new Map()));
    expect(s.topics[2][0].fromEarlier).toBe(true);
  });
});

import { planVsActualTopics, revisionsDone, topicSummary } from '../src/domain/progressStats';

describe('progress in topics (no hours shown)', () => {
  const prog = new Map([learned('P2-3', '2026-12-02'), learned('P1-1', '2026-12-03', { r1On: '2027-03-02' })]);
  it('counts learned topics per paper out of 76', () => {
    expect(topicSummary(seed, prog)).toEqual({ paper1: { done: 1, total: 27 }, paper2: { done: 1, total: 49 }, overall: { done: 2, total: 76 } });
    expect(revisionsDone(seed, prog)).toEqual({ done: 1, total: 228 });
  });
  it('plan vs actual counts topics: 76 planned by day 63', () => {
    const pts = planVsActualTopics(seed, prog, none, '2026-12-03');
    expect(pts[62].planned).toBe(76);
    expect(pts[0]).toMatchObject({ planned: 0, actual: 1 });
    expect(pts[1]).toMatchObject({ planned: 2, actual: 2 }); // Book-keeping and 1857 Revolt both finish on day 2
    expect(pts[2].actual).toBeNull();
  });
});

import { currentRound, isCompleted } from '../src/domain/today';
import { formatSpan } from '../src/domain/dates';

describe('weekly dates and hide completed', () => {
  it('week topics carry their dates within the week', () => {
    const s = weekSummary(weekView(seed, '2026-11-30', none, new Map()));
    expect(s.topics[2][0]).toMatchObject({ id: 'P2-1', first: '2026-12-02', last: '2026-12-03' });
    expect(formatSpan('2026-12-02', '2026-12-03')).toBe('Wed 2 – Thu 3 Dec');
    expect(formatSpan('2026-12-02', '2026-12-02')).toBe('Wed 2 Dec');
    expect(formatSpan('2026-11-30', '2026-12-02')).toBe('Mon 30 Nov – Wed 2 Dec');
  });
  it('completed means done for the current round; nothing else changes', () => {
    expect(currentRound(seed.meta.phases, '2026-12-02')).toBe('learn');
    expect(currentRound(seed.meta.phases, '2027-03-10')).toBe('r1');
    expect(currentRound(seed.meta.phases, '2026-11-01')).toBe('learn');
    const p = setLearnState(emptyProgress('P2-1'), 2, '2026-12-02');
    expect(isCompleted(p, 'learn')).toBe(true);
    expect(isCompleted(p, 'r1')).toBe(false);
  });
});
