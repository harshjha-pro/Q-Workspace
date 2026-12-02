import { toast } from '../components/Toast';
import type { PlanItem, Round } from '../domain/allocate';
import { setLearnState } from '../domain/progress';
import type { ItemState } from '../domain/today';
import type { Progress } from '../domain/types';
import { updateProgress } from './actions';

export const ROUND_LABEL: Record<Round, string> = { learn: 'Learn', r1: 'R1', r2: 'R2', r3: 'R3' };
export const STATE_WORD: Record<ItemState, string> = { todo: 'not started', progress: 'in progress', done: 'done' };

/** One tap moves Learn: not started → in progress → learned → not started; revision rounds toggle. */
export function nextState(round: Round, s: ItemState): ItemState {
  if (round !== 'learn') return s === 'done' ? 'todo' : 'done';
  return s === 'todo' ? 'progress' : s === 'progress' ? 'done' : 'todo';
}

export async function setItemState(item: Pick<PlanItem, 'id' | 'name'>, round: Round, state: ItemState, today: string) {
  const name = item.name;
  if (round === 'learn') {
    const ls = state === 'done' ? 2 : state === 'progress' ? 1 : 0;
    await updateProgress(item.id, (p) => setLearnState(p, ls, today), `${name}`);
    toast(state === 'done' ? `Nice. ${shortName(name)} learned.` : state === 'progress' ? `${shortName(name)}: in progress` : `${shortName(name)}: not started`, { undo: true });
  } else {
    const key = `${round}On` as 'r1On' | 'r2On' | 'r3On';
    await updateProgress(item.id, (p: Progress) => ({ ...p, [key]: state === 'done' ? (p[key] ?? today) : null }), name);
    toast(state === 'done' ? `${ROUND_LABEL[round]} done: ${shortName(name)}` : `${ROUND_LABEL[round]} unticked`, { undo: true });
  }
}

export function shortName(n: string): string {
  const s = n.split(/[:(]/)[0].trim();
  return s.length > 40 ? `${s.slice(0, 38)}…` : s;
}

