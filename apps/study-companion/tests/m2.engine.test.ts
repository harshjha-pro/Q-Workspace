import { describe, expect, it } from 'vitest';
import seedJson from '../src/domain/../seed/topics.seed.json';
import { allocate, capacityOf, dayTemplate, phaseItems } from '../src/domain/allocate';
import {
  countStudyDays,
  isStudyDay,
  nthStudyDay,
  planDayOf,
  studyDaysBetween,
  sundaysBetween,
  testDateForSunday,
} from '../src/domain/calendar';
import { addDays } from '../src/domain/dates';
import { emptyProgress, setLearnState } from '../src/domain/progress';
import { checkpoints, neededStudyDays, paperStatus, phaseStatus, statusFromMargin } from '../src/domain/status';
import type { Progress, Seed } from '../src/domain/types';

const seed = seedJson as Seed;
const [P1, P2, P3, P4] = seed.meta.phases;
const none = new Set<string>();
const noProgress = new Map<string, Progress>();

/** Progress where every item of the phase/paper whose plan finishes by `throughDay` is complete (on the given date). */
function followPlan(phaseIdx: number, throughDay: number, on: string, base = new Map<string, Progress>()): Map<string, Progress> {
  const phase = seed.meta.phases[phaseIdx];
  const out = new Map(base);
  for (const paper of [1, 2] as const) {
    const items = phaseItems(seed, phase, paper);
    const a = allocate(items, capacityOf(phase, paper), dayTemplate(phase));
    for (const it of items) {
      const startsBy = (a.startDay.get(it.id) ?? 99) <= throughDay;
      if (phase.id === 1 && startsBy && (a.finishDay.get(it.id) ?? 99) > throughDay) {
        out.set(it.id, setLearnState(out.get(it.id) ?? emptyProgress(it.id), 1, on));
      }
      // Revision: Today lists the topics that start each day and you finish them (last may overflow).
      const finishes = phase.id === 1 ? (a.finishDay.get(it.id) ?? 99) <= throughDay : startsBy;
      if (finishes) {
        const p = out.get(it.id) ?? emptyProgress(it.id);
        out.set(
          it.id,
          phase.id === 1 ? setLearnState(p, 2, on) : phase.id === 2 ? { ...p, r1On: on } : { ...p, r2On: on },
        );
      }
    }
  }
  return out;
}

describe('calendar', () => {
  it('Mon–Sat are study days, Sunday is not, off days are not', () => {
    expect(isStudyDay('2026-12-05')).toBe(true); // Sat
    expect(isStudyDay('2026-12-06')).toBe(false); // Sun
    expect(isStudyDay('2026-12-07', new Set(['2026-12-07']))).toBe(false);
  });
  it('numbers plan days from the phase start, skipping Sundays and off days', () => {
    expect(planDayOf('2026-12-02', '2026-12-02')).toBe(1);
    expect(planDayOf('2026-12-02', '2026-12-07')).toBe(5);
    expect(planDayOf('2026-12-02', '2026-12-06')).toBeNull();
    expect(planDayOf('2026-12-02', '2026-12-07', new Set(['2026-12-03']))).toBe(4);
  });
  it('counts signed study days between two dates', () => {
    expect(studyDaysBetween('2027-02-12', '2027-02-26')).toBe(12);
    expect(studyDaysBetween('2027-02-26', '2027-02-12')).toBe(-12);
    expect(studyDaysBetween('2027-02-12', '2027-02-12')).toBe(0);
  });
});

describe('A4: default plan days, no off days', () => {
  it('Phase 1 Plan Day 63 is Fri 12 Feb 2027', () => expect(nthStudyDay(P1.start, 63)).toBe('2027-02-12'));
  it('Phase 2 Plan Day 28 is Thu 1 Apr 2027', () => expect(nthStudyDay(P2.start, 28)).toBe('2027-04-01'));
  it('Phase 3 Plan Day 16 is Tue 4 May 2027', () => expect(nthStudyDay(P3.start, 16)).toBe('2027-05-04'));
  it('Phase 4 is 8 calendar days (7 Mon–Sat + its Sunday)', () => {
    expect(countStudyDays(P4.start, P4.end)).toBe(7);
    expect(P4.planDays).toBe(8);
  });
  it("latest-finish dates in the seed equal plan days + allowance", () => {
    for (const p of [P1, P2, P3]) expect(nthStudyDay(p.start, p.planDays + p.offDayAllowance)).toBe(p.latestFinish);
  });
});

describe('allocation', () => {
  it('Phase 1 fills exactly 63 days: Paper II 220 h at 3.5, Paper I 189 h at 3', () => {
    const a2 = allocate(phaseItems(seed, P1, 2), 3.5, dayTemplate(P1));
    const a1 = allocate(phaseItems(seed, P1, 1), 3, dayTemplate(P1));
    expect(a2.totalHours).toBe(220);
    expect(a1.totalHours).toBe(189);
    expect(a2.finishDay.get('P2-49')).toBe(63);
    expect(a1.finishDay.get('PS-7')).toBe(63);
  });
  it('pours the first Paper II topics across days as hours dictate', () => {
    const a2 = allocate(phaseItems(seed, P1, 2), 3.5, dayTemplate(P1));
    expect(a2.finishDay.get('P2-1')).toBe(2); // 6 h: 3.5 + 2.5
    expect(a2.startDay.get('P2-2')).toBe(2);
    expect(a2.finishDay.get('P2-2')).toBe(4); // 6 + 5 = 11 h → day 4
    expect(a2.perDay[0]).toEqual([{ id: 'P2-1', hours: 3.5 }]);
  });
  it('practice sets follow the last Paper I topic', () => {
    const items = phaseItems(seed, P1, 1);
    expect(items.slice(-8).map((i) => i.id)).toEqual(['P1-29', 'PS-1', 'PS-2', 'PS-3', 'PS-4', 'PS-5', 'PS-6', 'PS-7']);
  });
  it('Phase 2 skips clinic and close-out days and stretches to fit', () => {
    const t = dayTemplate(P2);
    expect(t.filter((k) => k === 'study')).toHaveLength(20);
    const a1 = allocate(phaseItems(seed, P2, 1), 2.5, t);
    expect(a1.totalHours).toBeCloseTo(168 * 0.31);
    expect(a1.perDay[5]).toEqual([]); // day 6 clinic
    expect(Math.max(...a1.finishDay.values())).toBe(23);
    expect(a1.perDay.slice(24).every((d) => d.length === 0)).toBe(true);
  });
  it('Phase 3 keeps analysis and repair days free', () => {
    const t = dayTemplate(P3);
    expect([t[8], t[14], t[15]]).toEqual(['special', 'special', 'special']);
  });
});

describe('status rules', () => {
  it('maps margin to status', () => {
    expect([2, 1, 0, -1, -2, -3, -9].map(statusFromMargin)).toEqual(['AHEAD', 'AHEAD', 'ON_TRACK', 'BEHIND', 'BEHIND', 'AT_RISK', 'AT_RISK']);
  });
  it('spec check: day 1, nothing done → finish Fri 12 Feb, slack 12, allowance 12, margin 0', () => {
    const s = phaseStatus(seed, P1, noProgress, none, '2026-12-02')!;
    expect(s.papers[2].projectedFinish).toBe('2027-02-12');
    expect(s.papers[1].projectedFinish).toBe('2027-02-12');
    expect(s.papers[2].slack).toBe(12);
    expect(s.papers[2].remainingAllowance).toBe(12);
    expect(s.status).toBe('ON_TRACK');
    expect(s.buffer).toBe(12);
  });
  it('following the plan exactly stays ON TRACK all through Phase 1', () => {
    for (const day of [2, 10, 30, 62, 63]) {
      const date = nthStudyDay(P1.start, day);
      const prog = followPlan(0, day - 1, addDays(date, -1));
      const s = phaseStatus(seed, P1, prog, none, date)!;
      expect([day, s.status, s.margin]).toEqual([day, 'ON_TRACK', 0]);
    }
  });
  it('a multi-day topic marked In progress on day 2 does not count as late', () => {
    const prog = new Map([['P2-1', setLearnState(emptyProgress('P2-1'), 1, '2026-12-02')]]);
    // Paper I: follow the plan for day 1.
    const withP1 = followPlan(0, 1, '2026-12-02', prog);
    withP1.delete('P2-1');
    withP1.set('P2-1', prog.get('P2-1')!);
    expect(paperStatus(seed, P1, 2, withP1, none, '2026-12-03').status).toBe('ON_TRACK');
    // …but if it was never started, Paper II is a day behind.
    expect(paperStatus(seed, P1, 2, new Map(), none, '2026-12-03').status).toBe('BEHIND');
  });
  it('finishing more than planned shows AHEAD', () => {
    const prog = followPlan(0, 10, '2026-12-05');
    expect(phaseStatus(seed, P1, prog, none, '2026-12-07')!.status).toBe('AHEAD');
  });
  it('defaults are ON TRACK at the start of Phases 2 and 3', () => {
    const learned = followPlan(0, 63, '2027-02-12');
    expect(phaseStatus(seed, P2, learned, none, P2.start)!.margin).toBe(0);
    const r1 = followPlan(1, 28, '2027-04-01', learned);
    expect(phaseStatus(seed, P3, r1, none, P3.start)!.margin).toBe(0);
  });
  it('following the plan stays ON TRACK through Phase 2 clinics and close-out', () => {
    const learned = followPlan(0, 63, '2027-02-12');
    for (const day of [6, 7, 13, 24, 25, 28]) {
      const date = nthStudyDay(P2.start, day);
      const prog = followPlan(1, day - 1, addDays(date, -1), learned);
      expect([day, phaseStatus(seed, P2, prog, none, date)!.status]).toEqual([day, 'ON_TRACK']);
    }
  });
  it('Phase 4 has no engine', () => {
    expect(phaseStatus(seed, P4, noProgress, none, P4.start)).toBeNull();
  });
  it('needed days: behind adds, ahead subtracts, fixed days stay', () => {
    const t = dayTemplate(P2);
    const a = allocate(phaseItems(seed, P2, 2), 3.5, t);
    expect(neededStudyDays(a, t, 0, 0)).toBeCloseTo(28);
    expect(neededStudyDays(a, t, 5, a.cumulative[5])).toBeCloseTo(23);
    expect(neededStudyDays(a, t, 5, a.cumulative[5] - 3.5)).toBeCloseTo(24);
    expect(neededStudyDays(a, t, 5, a.totalHours)).toBe(8); // 4 clinics + 4 close-out days still ahead
  });
});

describe('A6: three working days off in Phase 1', () => {
  const off = new Set(['2026-12-03', '2026-12-04', '2026-12-05']);
  const s = phaseStatus(seed, P1, noProgress, off, '2026-12-02')!;
  it('dates shift by 3 study days', () => {
    expect(s.papers[2].projectedFinish).toBe(nthStudyDay(P1.start, 66));
    expect(s.papers[2].projectedFinish).toBe('2027-02-16');
    expect(nthStudyDay(P1.start, 4, off)).toBe('2026-12-09');
  });
  it('buffer reduces by 3 and status stays ON TRACK', () => {
    expect(s.buffer).toBe(9);
    expect(s.papers[1].remainingAllowance).toBe(9);
    expect(s.status).toBe('ON_TRACK');
  });
  it('undo (removing the off days) restores everything', () => {
    const back = phaseStatus(seed, P1, noProgress, none, '2026-12-02')!;
    expect([back.buffer, back.papers[2].projectedFinish]).toEqual([12, '2027-02-12']);
  });
  it('an off day after the projected finish also stays ON TRACK', () => {
    const late = phaseStatus(seed, P1, noProgress, new Set(['2027-02-20']), '2026-12-02')!;
    expect([late.status, late.buffer]).toEqual(['ON_TRACK', 11]);
  });
});

describe('A7: a Sunday marked off', () => {
  const off = new Set(['2026-12-06']);
  it('moves the test to the next free day', () => {
    expect(testDateForSunday('2026-12-06', off)).toBe('2026-12-07');
    expect(testDateForSunday('2026-12-06', new Set(['2026-12-06', '2026-12-07']))).toBe('2026-12-08');
  });
  it('does not shift study dates or use the allowance', () => {
    const s = phaseStatus(seed, P1, noProgress, off, '2026-12-02')!;
    expect(s.papers[2].projectedFinish).toBe('2027-02-12');
    expect(s.papers[2].offDaysUsed).toBe(0);
    expect(s.buffer).toBe(12);
    expect(nthStudyDay(P1.start, 5, off)).toBe('2026-12-07');
  });
  it('numbers Sundays for weekly tests', () => {
    expect(sundaysBetween(P1.start, P1.end).slice(0, 2)).toEqual(['2026-12-06', '2026-12-13']);
  });
});

describe('A8: five study days skipped without marking them off', () => {
  it('becomes AT RISK (margin −5)', () => {
    const s = phaseStatus(seed, P1, noProgress, none, nthStudyDay(P1.start, 6))!;
    expect(s.margin).toBe(-5);
    expect(s.status).toBe('AT_RISK');
  });
  it('one or two skipped days are BEHIND', () => {
    expect(phaseStatus(seed, P1, noProgress, none, nthStudyDay(P1.start, 2))!.status).toBe('BEHIND');
    expect(phaseStatus(seed, P1, noProgress, none, nthStudyDay(P1.start, 3))!.margin).toBe(-2);
  });
  it('buffer overflow: far behind, the buffer is 0 and slack negative', () => {
    const s = phaseStatus(seed, P1, noProgress, none, '2027-02-10')!;
    expect(s.buffer).toBe(0);
    expect(s.worst.slack).toBeLessThan(0);
  });
});

describe('checkpoints', () => {
  it('lists Paper II parts, Paper I and practice sets for Phase 1 with on-track and latest dates', () => {
    const g = checkpoints(seed, seed.meta.phases, 1, noProgress, none, '2026-12-02').filter((x) => x.phaseId === 1);
    expect(g.map((x) => x.label)).toContain('Paper II Part I learned');
    const last = g.find((x) => x.id === 'p1-P1-ps')!;
    expect(last.onTrackDate).toBe('2027-02-12');
    expect(last.latestDate).toBe('2027-02-26');
    expect(last.state).toBe('on_track');
  });
  it('gates of later phases have no projection yet', () => {
    const g = checkpoints(seed, seed.meta.phases, 1, noProgress, none, '2026-12-02').filter((x) => x.phaseId === 2);
    expect(g.length).toBeGreaterThan(0);
    expect(g.every((x) => x.projectedDate === null && x.state === 'upcoming')).toBe(true);
  });
});

import { dayInfo, finalWeekList, planWeeks, testOn, todayList, weekView, weeklyTestScope } from '../src/domain/today';
import { caHours, streak } from '../src/domain/habits';

describe('day labels', () => {
  const phases = seed.meta.phases;
  it('labels plan days, Sundays, rest, buffer, mock and final week', () => {
    expect(dayInfo(phases, '2026-12-02', none).label).toBe('Plan Day 1 of 63');
    expect(dayInfo(phases, '2026-12-06', none).label).toBe('Sunday: test day');
    expect(dayInfo(phases, '2026-12-03', new Set(['2026-12-03'])).label).toBe('Rest day');
    expect(dayInfo(phases, '2027-02-13', none).label).toBe('Buffer day');
    expect(dayInfo(phases, '2027-04-25', none).label).toBe('Mock day');
    expect(dayInfo(phases, '2027-05-08', none).label).toBe('Final week · Day 1 of 8');
    expect(dayInfo(phases, '2027-05-15', none).label).toBe('Confidence Day');
    expect(dayInfo(phases, '2026-11-30', none).type).toBe('before');
  });
  it('marks clinic, close-out and special days', () => {
    expect(dayInfo(phases, nthStudyDay(P2.start, 6), none).dayKind).toBe('clinic');
    expect(dayInfo(phases, nthStudyDay(P2.start, 26), none).dayKind).toBe('closeout');
    expect(dayInfo(phases, nthStudyDay(P3.start, 9), none).specialName).toBe('Mock 1 analysis');
  });
  it('numbers weekly tests and moves them off a rest Sunday', () => {
    expect(testOn(phases, '2026-12-06', none)).toBe(1);
    expect(testOn(phases, '2026-12-13', none)).toBe(2);
    const off = new Set(['2026-12-13']);
    expect(testOn(phases, '2026-12-13', off)).toBeNull();
    expect(testOn(phases, '2026-12-14', off)).toBe(2);
  });
});

describe("today's list", () => {
  it('day 1: Paper II starts with Book-keeping (6 h, longer than 3.5 h, still shown)', () => {
    const t = todayList(seed, P1, 2, noProgress, '2026-12-02', none);
    expect(t.items.map((i) => i.item.id)).toEqual(['P2-1']);
    const t1 = todayList(seed, P1, 1, noProgress, '2026-12-02', none);
    expect(t1.items.map((i) => i.item.id)).toEqual(['P1-1']);
  });
  it('day 2 with Book-keeping in progress shows its rest plus the next topic', () => {
    const prog = new Map([['P2-1', setLearnState(emptyProgress('P2-1'), 1, '2026-12-02')]]);
    const t = todayList(seed, P1, 2, prog, '2026-12-03', none);
    expect(t.items.map((i) => [i.item.id, i.state, i.hours])).toEqual([
      ['P2-1', 'progress', 2.5],
      ['P2-2', 'todo', 5],
    ]);
  });
  it('a topic ticked today stays in the list; one finished earlier drops out', () => {
    const prog = new Map([['P2-1', setLearnState(emptyProgress('P2-1'), 2, '2026-12-03')]]);
    expect(todayList(seed, P1, 2, prog, '2026-12-03', none).items[0].state).toBe('done');
    expect(todayList(seed, P1, 2, prog, '2026-12-04', none).items[0].item.id).toBe('P2-2');
  });
  it('Phase 2 keeps unlearned Phase 1 topics on top and offers R1 only for learned ones', () => {
    const prog = followPlan(0, 63, '2027-02-12');
    prog.delete('P2-1');
    const t = todayList(seed, P2, 2, prog, P2.start, none);
    expect(t.rollover.map((r) => r.item.id)).toEqual(['P2-1']);
    expect(t.items[0].item.id).toBe('P2-2');
  });
  it('final week spreads R3 over seven days', () => {
    const t = finalWeekList(seed, P4, 2, noProgress, P4.start);
    expect(t).toHaveLength(Math.ceil(49 / 7));
  });
});

describe('week view and weekly test scope', () => {
  it('week 1 (30 Nov – 6 Dec) pours Paper II hours Wed–Sat only', () => {
    const w = weekView(seed, '2026-11-30', none, noProgress);
    expect(w.days[0].info.type).toBe('before');
    expect(w.plannedHours[2]).toBeCloseTo(14);
    expect(w.plannedHours[1]).toBeCloseTo(12);
    expect(w.days[2].pours[2]).toEqual([{ id: 'P2-1', name: expect.any(String), hours: 3.5, finishes: false, continued: false }]);
  });
  it('a rest day moves the week\'s work later', () => {
    const w = weekView(seed, '2026-11-30', new Set(['2026-12-03']), noProgress);
    expect(w.days[3].pours[2]).toEqual([]);
    expect(w.plannedHours[2]).toBeCloseTo(10.5);
  });
  it('lists the plan weeks', () => {
    const weeks = planWeeks(seed.meta.phases);
    expect(weeks[0]).toBe('2026-11-30');
    expect(weeks[weeks.length - 1]).toBe('2027-05-10');
  });
  it('first weekly test covers this week\'s finished topics', () => {
    const s = weeklyTestScope(seed, P1, '2026-12-06', none);
    expect(s.thisWeek.map((i) => i.id)).toContain('P2-1');
    expect(s.older).toEqual([]);
  });
});

describe('habits', () => {
  it('counts a streak ending today or yesterday, rest days do not break it', () => {
    const done = new Set(['2026-12-02', '2026-12-03', '2026-12-05']);
    expect(streak(done, '2026-12-05')).toBe(1);
    expect(streak(done, '2026-12-05', new Set(['2026-12-04']))).toBe(3);
    expect(streak(done, '2026-12-06', new Set(['2026-12-04']))).toBe(3);
    expect(streak(new Set(), '2026-12-06')).toBe(0);
  });
  it('credits current affairs up to 16 h', () => {
    expect(caHours(63)).toBeCloseTo(16);
    expect(caHours(200)).toBe(16);
  });
});
