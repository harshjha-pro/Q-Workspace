import Dexie, { type EntityTable } from 'dexie';
import type { ISODate, Progress, Seed, TopicRecord } from '../domain/types';

export interface PlanRecord {
  seedVersion: number;
  meta: Seed['meta'];
  order: Seed['order'];
}

export interface OffDay {
  date: ISODate;
  reason: string;
  createdAt: number;
}

export interface HabitEntry {
  date: ISODate;
  key: 'CA' | 'RECALL' | 'MCQ';
  done: boolean;
}

export interface TestRecord {
  id?: number;
  date: ISODate;
  type: 'weekly' | 'cumulative' | 'sectional' | 'exit' | 'mock';
  paper: 1 | 2 | 'both';
  questions: number;
  correct: number;
  wrong: number;
  netMarks: number;
  timeMin: number | null;
  weakTopicIds: string[];
  notes: string;
}

export interface ErrorRecord {
  id?: number;
  date: ISODate;
  topicId: string;
  type: 'concept' | 'memory' | 'silly' | 'time' | 'guess';
  what: string;
  idea: string;
  retestOn: ISODate;
  status: 'open' | 'cleared';
  attempts: number;
}

export interface Attachment {
  id?: number;
  topicId: string;
  kind: 'photo' | 'voice';
  mime: string;
  blob: Blob;
  bytes: number;
  durationSec: number | null;
  createdAt: number;
}

export interface SettingRecord {
  key: string;
  value: unknown;
}

export class StudyDB extends Dexie {
  topics!: EntityTable<TopicRecord, 'id'>;
  plan!: EntityTable<PlanRecord, 'seedVersion'>;
  progress!: EntityTable<Progress, 'topicId'>;
  offDays!: EntityTable<OffDay, 'date'>;
  habits!: Dexie.Table<HabitEntry, [ISODate, string]>;
  tests!: EntityTable<TestRecord, 'id'>;
  errors!: EntityTable<ErrorRecord, 'id'>;
  attachments!: EntityTable<Attachment, 'id'>;
  settings!: EntityTable<SettingRecord, 'key'>;

  constructor() {
    super('study-companion');
    this.version(1).stores({
      topics: 'id, paper, kind',
      plan: 'seedVersion',
      progress: 'topicId, mark, learnState',
      offDays: 'date',
      habits: '[date+key], date',
      tests: '++id, date',
      errors: '++id, retestOn, status, topicId',
      attachments: '++id, topicId',
      settings: 'key',
    });
  }
}

export const db = new StudyDB();

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key);
  return row ? (row.value as T) : fallback;
}

export function putSetting(key: string, value: unknown): Promise<string> {
  return db.settings.put({ key, value });
}
