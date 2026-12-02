import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useMemo, useState } from 'react';
import { todayISO } from '../domain/dates';
import { applyOverride, type PlanOverride } from '../domain/planOverride';
import { dueDates, type DueMap } from '../domain/schedule';
import { OVERRIDE_KEY } from './actions';
import { checkpoints, phaseStatus, type Gate, type PhaseStatus } from '../domain/status';
import { dayInfo, type DayInfo } from '../domain/today';
import type { ISODate, Progress, Seed } from '../domain/types';
import { db, type OffDay } from './db';

export interface EngineState {
  /** The effective plan (seed + your edits). */
  seed: Seed;
  /** The plan as shipped, before your edits. */
  base: Seed;
  /** Your edits (moved topics, details, tags). */
  override: PlanOverride;
  progress: Map<string, Progress>;
  off: Set<ISODate>;
  offDays: OffDay[];
  today: ISODate;
  day: DayInfo;
  status: PhaseStatus | null;
  gates: Gate[];
  /** Schedule due date per topic and round, with rest days applied. */
  due: DueMap;
}

/** Today's date in India, refreshed every minute so the app rolls over at midnight. */
export function useToday(): ISODate {
  const [t, setT] = useState(todayISO);
  useEffect(() => {
    const id = setInterval(() => setT(todayISO()), 60_000);
    const onVis = () => setT(todayISO());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  return t;
}

/** Plan content read from IndexedDB: the shipped plan, your edits, and the two combined. */
export function usePlan(): { base: Seed; override: PlanOverride; seed: Seed } | undefined {
  return useLiveQuery(async () => {
    const plan = await db.plan.toCollection().first();
    const topics = await db.topics.toArray();
    if (!plan) return undefined;
    const ov = ((await db.settings.get(OVERRIDE_KEY))?.value as PlanOverride | undefined) ?? null;
    const order = (id: string) => [...plan.order.learn.paper1, ...plan.order.learn.paper2].indexOf(id);
    topics.sort((a, b) => a.paper - b.paper || order(a.id) - order(b.id) || a.id.localeCompare(b.id, 'en', { numeric: true }));
    const base: Seed = {
      seedVersion: plan.seedVersion,
      meta: plan.meta,
      order: plan.order,
      topics: topics.map(({ learnOrder: _l, reviseOrder: _r, ...t }) => t),
    };
    return { base, override: ov ?? {}, seed: applyOverride(base, ov) };
  }, []);
}

/** Everything the Today and Plan screens need, recomputed live from the database. */
export function useSeed(): Seed | undefined {
  return usePlan()?.seed;
}

export function useEngine(): EngineState | undefined {
  const plan = usePlan();
  const seed = plan?.seed;
  const today = useToday();
  const progressRows = useLiveQuery(() => db.progress.toArray(), []);
  const offDays = useLiveQuery(() => db.offDays.orderBy('date').toArray(), []);

  return useMemo(() => {
    if (!seed || !progressRows || !offDays) return undefined;
    const progress = new Map(progressRows.map((p) => [p.topicId, p]));
    const off = new Set(offDays.map((o) => o.date));
    const day = dayInfo(seed.meta.phases, today, off);
    const status = day.type === 'before' ? phaseStatus(seed, seed.meta.phases[0], progress, off, today) : phaseStatus(seed, day.phase, progress, off, today);
    const gates = checkpoints(seed, seed.meta.phases, day.phase.id, progress, off, today);
    const due = dueDates(seed, off);
    return { seed, base: plan!.base, override: plan!.override, progress, off, offDays, today, day, status, gates, due };
  }, [plan, seed, progressRows, offDays, today]);
}
