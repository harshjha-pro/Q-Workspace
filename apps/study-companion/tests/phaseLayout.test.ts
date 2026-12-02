import { describe, expect, it } from 'vitest';
import seedJson from '../src/seed/topics.seed.json';
import { layoutPhases, scaledCapacity, settingsOf, validateSettings } from '../src/domain/phaseLayout';
import { applyOverride } from '../src/domain/planOverride';
import { validateSeed } from '../src/domain/seed';
import { phaseStatus } from '../src/domain/status';
import type { Seed } from '../src/domain/types';

const seed = seedJson as Seed;
const base = seed.meta.phases;

describe('plan dates & days', () => {
  it('default settings reproduce the seed phases exactly', () => {
    expect(layoutPhases(base, settingsOf(base))).toEqual(base);
  });
  it('moving the start date shifts every phase', () => {
    const s = settingsOf(base);
    const p = layoutPhases(base, { ...s, start: '2026-12-07' }); // Mon, 3 study days later
    expect(p[0].start).toBe('2026-12-07');
    expect(p[0].latestFinish).toBe('2027-03-03');
    expect(p[1].start > base[1].start).toBe(true);
    expect(p.every((x, i) => i === 0 || x.start === addDay(p[i - 1].end))).toBe(true);
  });
  it('longer learning moves the revision phases later and keeps their special days', () => {
    const s = settingsOf(base);
    s.phases[0] = { ...s.phases[0], days: 70 };
    const p = layoutPhases(base, s);
    expect(p[1].start > base[1].start).toBe(true);
    expect(p[1].clinicPlanDays).toEqual([6, 12, 18, 24]);
    expect(p[1].closeoutPlanDays).toEqual([25, 26, 27, 28]);
    expect(p[2].mocks).toHaveLength(2);
    expect(Object.values(p[2].specialPlanDays!)).toEqual(['Mock 1 analysis', 'Mock 2 analysis', 'Repair day']);
    expect(validateSeed({ ...seed, meta: { ...seed.meta, phases: p } })).toEqual([]);
  });
  it('shorter R1 recomputes clinics and close-out', () => {
    const s = settingsOf(base);
    s.phases[1] = { ...s.phases[1], days: 20 };
    const p = layoutPhases(base, s)[1];
    expect(p.closeoutPlanDays).toEqual([17, 18, 19, 20]);
    expect(p.clinicPlanDays).toEqual([6, 12]);
  });
  it('final week days are calendar days', () => {
    const s = settingsOf(base);
    s.phases[3] = { days: 10, buffer: 0 };
    expect(layoutPhases(base, s)[3].end).toBe('2027-05-17');
  });
  it('scales daily hours to fit new days', () => {
    expect(scaledCapacity({ paper1: 3, paper2: 3.5 }, 63, 50)).toEqual({ paper1: 4, paper2: 4.5 });
    expect(scaledCapacity({ paper1: 3, paper2: 3.5 }, 63, 63)).toEqual({ paper1: 3, paper2: 3.5 });
  });
  it('fitting days and hours keeps the plan ON TRACK; too few days without more hours does not', () => {
    const s = settingsOf(base);
    s.phases[0] = { days: 50, buffer: 12, capacity: scaledCapacity({ paper1: 3, paper2: 3.5 }, 63, 50) };
    const eff = applyOverride(seed, { plan: s });
    expect(['ON_TRACK', 'AHEAD']).toContain(phaseStatus(eff, eff.meta.phases[0], new Map(), new Set(), '2026-12-02')!.status);
    s.phases[0] = { days: 50, buffer: 12, capacity: { paper1: 3, paper2: 3.5 } };
    const tight = applyOverride(seed, { plan: s });
    expect(phaseStatus(tight, tight.meta.phases[0], new Map(), new Set(), '2026-12-02')!.status).toBe('AT_RISK');
  });
  it('rejects bad settings and the plan ignores them', () => {
    const s = settingsOf(base);
    s.phases[0] = { ...s.phases[0], days: 0 };
    expect(validateSettings(s, base).length).toBeGreaterThan(0);
    expect(applyOverride(seed, { plan: s }).meta.phases).toEqual(base);
  });
});

function addDay(d: string): string {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}
