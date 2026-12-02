import { useLiveQuery } from 'dexie-react-hooks';
import { emptyProgress } from '../domain/progress';
import type { Progress, TopicRecord } from '../domain/types';
import { db } from './db';

export function useTopics(): TopicRecord[] | undefined {
  return useLiveQuery(() => db.topics.toArray(), []);
}

export function useTopic(id: string): TopicRecord | null | undefined {
  return useLiveQuery(async () => (await db.topics.get(id)) ?? null, [id]);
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
