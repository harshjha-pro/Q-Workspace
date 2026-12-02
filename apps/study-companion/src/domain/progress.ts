import type { ISODate, LearnState, Mark, Progress, TickKey } from './types';

export const TICK_KEYS: TickKey[] = ['learn', 'flow', 'voice', 'r1', 'r2', 'r3'];

export const TICK_LABELS: Record<TickKey, string> = {
  learn: 'Learn',
  flow: 'Flow',
  voice: 'Voice',
  r1: 'R1',
  r2: 'R2',
  r3: 'R3',
};

export const LEARN_STATE_LABELS: Record<LearnState, string> = {
  0: 'Not started',
  1: 'In progress',
  2: 'Learned',
};

export const MARK_LABELS: Record<Mark, string> = {
  none: 'Not marked',
  green: 'GREEN',
  amber: 'AMBER',
  red: 'RED',
};

export function emptyProgress(topicId: string): Progress {
  return {
    topicId,
    learnState: 0,
    learnedOn: null,
    flowDone: false,
    flowOn: null,
    voiceDone: false,
    voiceOn: null,
    r1On: null,
    r2On: null,
    r3On: null,
    mark: 'none',
    star: false,
    notes: '',
  };
}

export interface Tick {
  key: TickKey;
  label: string;
  done: boolean;
  on: ISODate | null;
}

export function ticks(p: Progress): Tick[] {
  const done: Record<TickKey, [boolean, ISODate | null]> = {
    learn: [p.learnState === 2, p.learnedOn],
    flow: [p.flowDone, p.flowOn],
    voice: [p.voiceDone, p.voiceOn],
    r1: [p.r1On !== null, p.r1On],
    r2: [p.r2On !== null, p.r2On],
    r3: [p.r3On !== null, p.r3On],
  };
  return TICK_KEYS.map((key) => ({ key, label: TICK_LABELS[key], done: done[key][0], on: done[key][1] }));
}

export function doneCount(p: Progress): number {
  return ticks(p).filter((t) => t.done).length;
}

/** Screen-reader text for the six dots, e.g. "Learn done, Flow not done, …". */
export function ticksA11yLabel(p: Progress): string {
  return ticks(p)
    .map((t) => `${t.label} ${t.done ? 'done' : 'not done'}`)
    .join(', ');
}

export function setLearnState(p: Progress, state: LearnState, today: ISODate): Progress {
  if (p.learnState === state) return p;
  return {
    ...p,
    learnState: state,
    learnedOn: state === 2 ? (p.learnedOn ?? today) : null,
  };
}

/** Flips one of the six ticks. Ticking records today's date; unticking clears it. */
export function toggleTick(p: Progress, key: TickKey, today: ISODate): Progress {
  switch (key) {
    case 'learn':
      return setLearnState(p, p.learnState === 2 ? 1 : 2, today);
    case 'flow':
      return { ...p, flowDone: !p.flowDone, flowOn: p.flowDone ? null : today };
    case 'voice':
      return { ...p, voiceDone: !p.voiceDone, voiceOn: p.voiceDone ? null : today };
    case 'r1':
      return { ...p, r1On: p.r1On ? null : today };
    case 'r2':
      return { ...p, r2On: p.r2On ? null : today };
    case 'r3':
      return { ...p, r3On: p.r3On ? null : today };
  }
}

/** Picking the current mark again clears it. */
export function setMark(p: Progress, mark: Mark): Progress {
  return { ...p, mark: p.mark === mark ? 'none' : mark };
}

/** Mark suggested by an MCQ check out of 10: 8+ GREEN, 5–7 AMBER, 4 or fewer RED. */
export function markFromScore(correctOutOf10: number): Mark {
  if (correctOutOf10 >= 8) return 'green';
  if (correctOutOf10 >= 5) return 'amber';
  return 'red';
}
