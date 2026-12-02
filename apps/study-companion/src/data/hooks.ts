import { useLiveQuery } from 'dexie-react-hooks';
import { emptyProgress } from '../domain/progress';
import type { Progress, TopicRecord } from '../domain/types';
import { db } from './db';
import { OVERRIDE_KEY } from './actions';
import type { PlanOverride } from '../domain/planOverride';

async function readOverride(): Promise<PlanOverride> {
  return ((await db.settings.get(OVERRIDE_KEY))?.value as PlanOverride | undefined) ?? {};
}

async function tagOverrides(): Promise<Record<string, string[]>> {
  return (await readOverride()).tags ?? {};
}

/** Topics with your edits applied: tags, and learn positions from any moved order. */
export function useTopics(): TopicRecord[] | undefined {
  return useLiveQuery(async () => {
    const [rows, ov] = await Promise.all([db.topics.toArray(), readOverride()]);
    const tags = ov.tags ?? {};
    const pos = new Map<string, number>();
    for (const list of [ov.learn?.paper1, ov.learn?.paper2]) list?.forEach((id, i) => pos.set(id, i + 1));
    return rows.map((t) => ({ ...t, ...(tags[t.id] ? { tags: tags[t.id] } : {}), ...(pos.has(t.id) ? { learnOrder: pos.get(t.id)! } : {}) }));
  }, []);
}

export function useTopic(id: string): TopicRecord | null | undefined {
  return useLiveQuery(async () => {
    const [t, tags] = await Promise.all([db.topics.get(id), tagOverrides()]);
    if (!t) return null;
    return tags[id] ? { ...t, tags: tags[id] } : t;
  }, [id]);
}

export function useOverride(): PlanOverride | undefined {
  return useLiveQuery(async () => ((await db.settings.get(OVERRIDE_KEY))?.value as PlanOverride | undefined) ?? {}, []);
}

export function useProgressMap(): Map<string, Progress> | undefined {
  return useLiveQuery(async () => {
    const rows = await db.progress.toArray();
    return new Map(rows.map((r) => [r.topicId, r]));
  }, []);
}

export function useProgress(id: string): Progress | undefined {
  return useLiveQuery(async () => (await db.progress.get(id)) ?? emptyProgress(id), [id]);
}
