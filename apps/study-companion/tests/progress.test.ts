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
