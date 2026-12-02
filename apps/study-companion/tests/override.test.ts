import { describe, expect, it } from 'vitest';
import seedJson from '../src/seed/topics.seed.json';
import { phaseItems } from '../src/domain/allocate';
import { dueDates } from '../src/domain/schedule';
import { applyOverride, moveTopic, movedTopics, orderFor, startDateOf, TAG_OPTIONS, withOrder } from '../src/domain/planOverride';
import { buildTopicRecords, validateSeed } from '../src/domain/seed';
import { phaseStatus } from '../src/domain/status';
import { allTags, DEFAULT_FILTER, filterTopics } from '../src/domain/topicList';
import type { Seed } from '../src/domain/types';

const seed = seedJson as Seed;
const [P1, P2] = seed.meta.phases;
const none = new Set<string>();

describe('tags', () => {
  it('every topic has at least one default tag; seed still valid', () => {
    expect(seed.seedVersion).toBe(2);
    expect(validateSeed(seed)).toEqual([]);
    expect(seed.topics.every((t) => (t.tags ?? []).length > 0)).toBe(true);
    expect(seed.topics.find((t) => t.id === 'P2-3')?.tags).toEqual(['Practical']);
  });
  it('override replaces tags for a topic', () => {
    const eff = applyOverride(seed, { tags: { 'P2-3': ['Practical', 'Important'] } });
    expect(eff.topics.find((t) => t.id === 'P2-3')?.tags).toEqual(['Practical', 'Important']);
    expect(seed.topics.find((t) => t.id === 'P2-3')?.tags).toEqual(['Practical']); // seed untouched
  });
  it('filter by tag and search by tag', () => {
    const topics = buildTopicRecords(seed);
    const practical = filterTopics(topics, new Map(), { ...DEFAULT_FILTER, tags: ['Practical'] });
    expect(practical.every((t) => t.tags?.includes('Practical'))).toBe(true);
    expect(practical.length).toBeGreaterThan(10);
    expect(filterTopics(topics, new Map(), { ...DEFAULT_FILTER, search: 'conceptual' }).length).toBe(topics.filter((t) => t.tags?.includes('Conceptual')).length);
    expect(allTags(topics, TAG_OPTIONS)).toEqual(['Theory', 'Practical', 'Conceptual', 'Factual']);
  });
});

describe('moving a topic', () => {
  it('moves P2-3 (Final Accounts, due Tue 8 Dec) to start on Wed 2 Dec', () => {
    const r = moveTopic(seed, P1, 'P2-3', '2026-12-02', none)!;
    expect(r.order[0]).toBe('P2-3');
    expect(r.startDate).toBe('2026-12-02');
    expect(r.approximate).toBe(false);
    const eff = applyOverride(seed, withOrder({}, P1, 2, r.order));
    expect(startDateOf(eff, P1, 2, 'P2-3', none)).toBe('2026-12-02');
    expect(startDateOf(eff, P1, 2, 'P2-1', none)).toBe('2026-12-04'); // pushed after 8 h
    expect(dueDates(eff, none).get('P2-3')?.learn).toBe('2026-12-04');
  });
  it('moves a topic later; a Sunday target snaps to Monday', () => {
    const r = moveTopic(seed, P1, 'P2-1', '2026-12-13', none)!; // Sunday
    expect(r.startDate >= '2026-12-12' && r.startDate <= '2026-12-15').toBe(true);
    expect(orderFor(applyOverride(seed, withOrder({}, P1, 2, r.order)), P1, 2)[0]).toBe('P2-2');
  });
  it('the whole plan still adds up: same hours, ON TRACK at the start', () => {
    const r = moveTopic(seed, P1, 'P1-24', '2026-12-05', none)!;
    const eff = applyOverride(seed, withOrder({}, P1, 1, r.order));
    expect(validateSeed(eff)).toEqual([]);
    expect(phaseItems(eff, P1, 1).reduce((s, i) => s + i.hours, 0)).toBe(189);
    expect(phaseStatus(eff, P1, new Map(), none, '2026-12-02')!.status).toBe('ON_TRACK');
    expect([...movedTopics(seed, withOrder({}, P1, 1, r.order))]).toContain('P1-24');
  });
  it('moving in R1 changes only Phase 2, not R2', () => {
    const r = moveTopic(seed, P2, 'P2-49', P2.start, none)!;
    const eff = applyOverride(seed, withOrder({}, P2, 2, r.order));
    expect(orderFor(eff, P2, 2)[0]).toBe('P2-49');
    expect(orderFor(eff, seed.meta.phases[2], 2)[0]).toBe('P2-1');
  });
  it('an override that does not match the seed is ignored', () => {
    const eff = applyOverride(seed, { learn: { paper2: ['P2-1', 'P2-2'] } });
    expect(eff.order.learn.paper2).toEqual(seed.order.learn.paper2);
  });
});
