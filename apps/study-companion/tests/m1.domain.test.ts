import { describe, expect, it } from 'vitest';
import seedJson from '../src/seed/topics.seed.json';
import { phaseForDate } from '../src/domain/calendar';
import { addDays, dayOfWeek, diffDays, formatLong, formatShort, isISODate, startOfWeek, todayISO } from '../src/domain/dates';
import { doneCount, emptyProgress, markFromScore, setLearnState, setMark, ticksA11yLabel, toggleTick } from '../src/domain/progress';
import { buildTopicRecords, syllabusHours, validateSeed } from '../src/domain/seed';
import { DEFAULT_FILTER, filterTopics } from '../src/domain/topicList';
import type { Progress, Seed } from '../src/domain/types';

const seed = seedJson as Seed;
const clone = (): Seed => JSON.parse(JSON.stringify(seed));

describe('seed', () => {
  it('is valid', () => {
    expect(validateSeed(seed)).toEqual([]);
  });
  it('has 78 topics: Paper I 29 (2 habits), Paper II 49', () => {
    expect(seed.topics).toHaveLength(78);
    expect(seed.topics.filter((t) => t.paper === 1)).toHaveLength(29);
    expect(seed.topics.filter((t) => t.kind === 'habit').map((t) => t.id)).toEqual(['P1-20', 'P1-21']);
    expect(seed.topics.filter((t) => t.paper === 2)).toHaveLength(49);
  });
  it('totals 184 h for Paper I and 220 h for Paper II (404 overall)', () => {
    expect(syllabusHours(seed)).toEqual({ paper1: 184, paper2: 220 });
  });
  it('gives every topic a subject', () => {
    expect(seed.topics.every((t) => typeof t.subject === 'string' && t.subject.length > 0)).toBe(true);
    expect(seed.topics.find((t) => t.id === 'P2-3')?.subject).toBe('Accounting');
  });
  it('attaches learn and revise positions', () => {
    const recs = buildTopicRecords(seed);
    const byId = new Map(recs.map((r) => [r.id, r]));
    expect(byId.get('P1-14')?.learnOrder).toBe(2);
    expect(byId.get('P1-14')?.reviseOrder).toBe(22);
    expect(byId.get('P2-8')?.learnOrder).toBe(4);
    expect(byId.get('P1-20')?.learnOrder).toBeNull();
  });
  it('rejects a duplicate id, unknown order entry and bad phase dates', () => {
    const s = clone();
    s.topics.push({ ...s.topics[0] });
    s.order.learn.paper2.push('P9-9');
    s.meta.phases[1].start = '2027-02-31';
    const errs = validateSeed(s);
    expect(errs.some((e) => e.includes('Duplicate topic id P1-1'))).toBe(true);
    expect(errs.some((e) => e.includes('unknown topic P9-9'))).toBe(true);
    expect(errs.some((e) => e.includes('Phase 2: invalid dates'))).toBe(true);
  });
  it('rejects a topic missing from the learn order', () => {
    const s = clone();
    s.order.learn.paper1 = s.order.learn.paper1.filter((id) => id !== 'P1-5');
    expect(validateSeed(s)).toContain('P1-5 is missing from the learn order');
  });
});

describe('dates', () => {
  it('validates calendar dates', () => {
    expect(isISODate('2027-02-28')).toBe(true);
    expect(isISODate('2027-02-29')).toBe(false);
    expect(isISODate('2026-12-2')).toBe(false);
  });
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(diffDays('2026-12-02', '2027-02-12')).toBe(72);
  });
  it('knows the weekday and week start (Monday)', () => {
    expect(dayOfWeek('2026-12-02')).toBe(3); // Wednesday
    expect(dayOfWeek('2026-12-06')).toBe(0); // Sunday
    expect(startOfWeek('2026-12-06')).toBe('2026-11-30');
    expect(startOfWeek('2026-12-07')).toBe('2026-12-07');
  });
  it('formats as in the spec and mockups', () => {
    expect(formatShort('2026-12-02')).toBe('Wed 2 Dec');
    expect(formatLong('2026-12-02')).toBe('Wed, 2 Dec 2026');
  });
  it("uses India's date, not the device's UTC date", () => {
    // 20:00 UTC on 1 Dec is already 2 Dec 01:30 in India.
    expect(todayISO(new Date('2026-12-01T20:00:00Z'))).toBe('2026-12-02');
    expect(todayISO(new Date('2026-12-02T18:29:00Z'))).toBe('2026-12-02');
    expect(todayISO(new Date('2026-12-02T18:30:00Z'))).toBe('2026-12-03');
  });
  it('finds the phase for a date', () => {
    expect(phaseForDate('2026-12-02', seed.meta.phases).id).toBe(1);
    expect(phaseForDate('2027-03-01', seed.meta.phases).id).toBe(2);
    expect(phaseForDate('2027-05-15', seed.meta.phases).id).toBe(4);
    expect(phaseForDate('2026-11-01', seed.meta.phases).id).toBe(1);
  });
});

describe('progress', () => {
  const T = '2026-12-02';
  it('learning records the date; unlearning clears it', () => {
    const p = setLearnState(emptyProgress('P2-1'), 2, T);
    expect(p.learnState).toBe(2);
    expect(p.learnedOn).toBe(T);
    expect(setLearnState(p, 1, T).learnedOn).toBeNull();
  });
  it('re-marking learned keeps the original date', () => {
    const p = setLearnState(emptyProgress('P2-1'), 2, T);
    expect(setLearnState(p, 2, '2026-12-09').learnedOn).toBe(T);
  });
  it('toggles each of the six ticks with dates', () => {
    let p = emptyProgress('P2-1');
    for (const k of ['learn', 'flow', 'voice', 'r1', 'r2', 'r3'] as const) p = toggleTick(p, k, T);
    expect(doneCount(p)).toBe(6);
    expect(p.flowOn).toBe(T);
    p = toggleTick(p, 'r2', T);
    expect(p.r2On).toBeNull();
    expect(doneCount(p)).toBe(5);
  });
  it('picking the same mark again clears it', () => {
    const p = setMark(emptyProgress('x'), 'red');
    expect(p.mark).toBe('red');
    expect(setMark(p, 'red').mark).toBe('none');
  });
  it('maps MCQ scores to marks', () => {
    expect([10, 8, 7, 5, 4, 0].map(markFromScore)).toEqual(['green', 'green', 'amber', 'amber', 'red', 'red']);
  });
  it('names the dots for screen readers', () => {
    const p = toggleTick(emptyProgress('x'), 'learn', T);
    expect(ticksA11yLabel(p)).toBe('Learn done, Flow not done, Voice not done, R1 not done, R2 not done, R3 not done');
  });
});

describe('topic list', () => {
  const topics = buildTopicRecords(seed);
  const prog = new Map<string, Progress>();
  prog.set('P2-3', { ...setLearnState(emptyProgress('P2-3'), 2, '2026-12-02'), mark: 'red' });
  prog.set('P1-1', { ...emptyProgress('P1-1'), mark: 'green', flowDone: true });

  it('plan order puts Paper II first, in learn order', () => {
    const list = filterTopics(topics, prog, DEFAULT_FILTER);
    expect(list.slice(0, 4).map((t) => t.id)).toEqual(['P2-1', 'P2-2', 'P2-3', 'P2-8']);
    expect(list[49].id).toBe('P1-1');
    expect(list[50].id).toBe('P1-14');
    expect(list.slice(-2).map((t) => t.id)).toEqual(['P1-20', 'P1-21']);
  });
  it('filters by paper, mark and status', () => {
    expect(filterTopics(topics, prog, { ...DEFAULT_FILTER, paper: 1 })).toHaveLength(29);
    expect(filterTopics(topics, prog, { ...DEFAULT_FILTER, marks: ['red'] }).map((t) => t.id)).toEqual(['P2-3']);
    const notLearned = filterTopics(topics, prog, { ...DEFAULT_FILTER, status: ['notLearned'] });
    expect(notLearned).toHaveLength(75); // 76 scheduled topics minus P2-3
    const flowMissingP1 = filterTopics(topics, prog, { ...DEFAULT_FILTER, paper: 1, status: ['flowMissing'] });
    expect(flowMissingP1.find((t) => t.id === 'P1-1')).toBeUndefined();
  });
  it('searches name, id and subject, all words', () => {
    expect(filterTopics(topics, prog, { ...DEFAULT_FILTER, search: 'final accounts' }).map((t) => t.id)).toEqual(['P2-3']);
    expect(filterTopics(topics, prog, { ...DEFAULT_FILTER, search: 'p2-16' }).map((t) => t.id)).toEqual(['P2-16']);
    expect(filterTopics(topics, prog, { ...DEFAULT_FILTER, search: 'law' })).toHaveLength(2);
  });
  it('sorts by mark with RED first', () => {
    const list = filterTopics(topics, prog, { ...DEFAULT_FILTER, sort: 'mark' });
    expect(list[0].id).toBe('P2-3');
    expect(list[1].id).toBe('P1-1');
  });
});
