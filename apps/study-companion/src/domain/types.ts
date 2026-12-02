/** Local calendar date as text, YYYY-MM-DD (Asia/Calcutta). Never a timestamp. */
export type ISODate = string;

export type PaperNo = 1 | 2;
export type PaperKey = 'paper1' | 'paper2';
export type TopicKind = 'topic' | 'habit';

export interface SeedTopic {
  id: string;
  paper: PaperNo;
  group: string;
  subject: string;
  name: string;
  hours: number;
  kind: TopicKind;
  /** Study-type tags (Theory, Practical, Conceptual, Factual, or your own). */
  tags?: string[];
}

export interface PracticeSet {
  id: string;
  name: string;
  hours: number;
  paper: PaperNo;
  subject?: string;
}

export interface Phase {
  id: number;
  name: string;
  start: ISODate;
  end: ISODate;
  planDays: number;
  offDayAllowance: number;
  capacity?: Record<PaperKey, number>;
  hoursWeight?: Record<PaperKey, number>;
  clinicPlanDays?: number[];
  closeoutPlanDays?: number[];
  specialPlanDays?: Record<string, string>;
  mocks?: ISODate[];
  latestFinish?: ISODate;
}

export interface SeedMeta {
  title: string;
  phases: Phase[];
  practiceSets: PracticeSet[];
  studyDays: string;
  testDay: string;
  marksPerQuestion: number;
  negativeFraction: string;
}

export interface Seed {
  seedVersion: number;
  meta: SeedMeta;
  order: {
    learn: Record<PaperKey, string[]>;
    revise: Record<PaperKey, string[]>;
    /** Optional per-phase revision order (set when you move a topic in R1, R2 or R3 only). */
    byPhase?: Record<string, Record<PaperKey, string[]>>;
  };
  topics: SeedTopic[];
}

/** A topic as stored in the database: seed fields plus its positions in the two orders. */
export interface TopicRecord extends SeedTopic {
  /** 1-based position in the learn order of its paper; null for habits. */
  learnOrder: number | null;
  /** 1-based position in the revise order of its paper; null if not revised. */
  reviseOrder: number | null;
}

/** 0 = not started, 1 = in progress, 2 = learned. */
export type LearnState = 0 | 1 | 2;
export type Mark = 'none' | 'green' | 'amber' | 'red';

export interface Progress {
  topicId: string;
  learnState: LearnState;
  learnedOn: ISODate | null;
  flowDone: boolean;
  flowOn: ISODate | null;
  voiceDone: boolean;
  voiceOn: ISODate | null;
  r1On: ISODate | null;
  r2On: ISODate | null;
  r3On: ISODate | null;
  mark: Mark;
  star: boolean;
  notes: string;
}

export type TickKey = 'learn' | 'flow' | 'voice' | 'r1' | 'r2' | 'r3';
