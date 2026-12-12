import { useLiveQuery } from 'dexie-react-hooks';
import { emptyProgress } from '../domain/progress';
import type { Progress, TopicRecord } from '../domain/types';
import { db } from './db';
import { OVERRIDE_KEY } from './actions';
import { editedTopic, type PlanOverride } from '../domain/planOverride';

async function readOverride(): Promise<PlanOverride> {
  return ((await db.settings.get(OVERRIDE_KEY))?.value as PlanOverride | undefined) ?? {};
}

/** Topics with your edits applied: tags, and learn positions from any moved order. */
export function useTopics(): TopicRecord[] | undefined {
  return useLiveQuery(async () => {
    const [rows, ov] = await Promise.all([db.topics.toArray(), readOverride()]);
    const pos = new Map<string, number>();
    for (const list of [ov.learn?.paper1, ov.learn?.paper2]) list?.forEach((id, i) => pos.set(id, i + 1));
    return rows.map((t) => ({ ...editedTopic(t, ov), ...(pos.has(t.id) ? { learnOrder: pos.get(t.id)! } : {}) }));
  }, []);
}

export function useTopic(id: string): TopicRecord | null | undefined {
  return useLiveQuery(async () => {
    const [t, ov] = await Promise.all([db.topics.get(id), readOverride()]);
    return t ? editedTopic(t, ov) : null;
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

export const HIDE_COMPLETED_KEY = 'hideCompleted';

/** "Hide completed" view setting (shared by Today, Plan, Topics and Edit). Only hides; never deletes. */
export function useHideCompleted(): [boolean, (on: boolean) => void] {
  const v = useLiveQuery(async () => ((await db.settings.get(HIDE_COMPLETED_KEY))?.value as boolean | undefined) ?? false, []);
  return [!!v, (on: boolean) => void db.settings.put({ key: HIDE_COMPLETED_KEY, value: on })];
}
