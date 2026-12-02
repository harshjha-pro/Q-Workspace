import { todayISO } from '../domain/dates';
import { emptyProgress } from '../domain/progress';
import type { PlanOverride } from '../domain/planOverride';
import type { ISODate, Progress } from '../domain/types';
import { db, putSetting } from './db';

/**
 * Writes to user data go through here so every change can be undone and so the
 * first meaningful action asks the browser for persistent storage.
 */

interface UndoEntry {
  label: string;
  undo: () => Promise<void>;
}

const undoStack: UndoEntry[] = [];
const listeners = new Set<() => void>();

export function onUndoChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function lastUndo(): UndoEntry | undefined {
  return undoStack[undoStack.length - 1];
}

function pushUndo(entry: UndoEntry) {
  undoStack.push(entry);
  if (undoStack.length > 50) undoStack.shift();
  listeners.forEach((l) => l());
}

export async function undoLast(): Promise<string | null> {
  const e = undoStack.pop();
  listeners.forEach((l) => l());
  if (!e) return null;
  await e.undo();
  return e.label;
}

let persistAsked = false;
export async function requestPersistence(): Promise<boolean | null> {
  if (persistAsked) return null;
  persistAsked = true;
  try {
    if (!navigator.storage?.persist) return null;
    const already = await navigator.storage.persisted();
    const granted = already || (await navigator.storage.persist());
    await putSetting('persistGranted', granted);
    return granted;
  } catch {
    return null;
  }
}

export function today(): ISODate {
  return todayISO();
}

/** Applies a pure change to a topic's progress, recording an undo step. */
export async function updateProgress(
  topicId: string,
  change: (p: Progress) => Progress,
  label: string,
  opts: { undoable?: boolean } = {},
): Promise<Progress> {
  const before = (await db.progress.get(topicId)) ?? null;
  const next = change(before ?? emptyProgress(topicId));
  await db.progress.put(next);
  if (opts.undoable !== false) {
    pushUndo({
      label,
      undo: async () => {
        if (before) await db.progress.put(before);
        else await db.progress.delete(topicId);
      },
    });
  }
  void requestPersistence();
  return next;
}

// ---------- Off days ----------

export async function markOff(date: ISODate, reason: string): Promise<void> {
  const before = (await db.offDays.get(date)) ?? null;
  await db.offDays.put({ date, reason: reason.trim(), createdAt: Date.now() });
  pushUndo({
    label: 'Rest day',
    undo: async () => {
      if (before) await db.offDays.put(before);
      else await db.offDays.delete(date);
    },
  });
  void requestPersistence();
}

export async function unmarkOff(date: ISODate): Promise<void> {
  const before = await db.offDays.get(date);
  if (!before) return;
  await db.offDays.delete(date);
  pushUndo({ label: 'Remove rest day', undo: async () => void (await db.offDays.put(before)) });
}

export async function editOffReason(date: ISODate, reason: string): Promise<void> {
  await db.offDays.update(date, { reason: reason.trim() });
}

// ---------- Habits ----------

export async function toggleHabit(date: ISODate, key: 'CA' | 'RECALL' | 'MCQ'): Promise<boolean> {
  const row = await db.habits.get([date, key]);
  const done = !row?.done;
  await db.habits.put({ date, key, done });
  pushUndo({
    label: 'Habit',
    undo: async () => {
      if (row) await db.habits.put(row);
      else await db.habits.delete([date, key]);
    },
  });
  void requestPersistence();
  return done;
}

// ---------- Small key/value state (clinic checklists, etc.) ----------

export async function setFlag(key: string, value: unknown): Promise<void> {
  await putSetting(key, value);
}

// ---------- Plan override (moved topics, tags) ----------

export const OVERRIDE_KEY = 'planOverride';

export async function getOverride(): Promise<PlanOverride> {
  return ((await db.settings.get(OVERRIDE_KEY))?.value as PlanOverride | undefined) ?? {};
}

/** Saves your plan edits (never touches the seed); undoable. */
export async function saveOverride(next: PlanOverride, label: string): Promise<void> {
  const before = await getOverride();
  await putSetting(OVERRIDE_KEY, next);
  pushUndo({ label, undo: async () => void (await putSetting(OVERRIDE_KEY, before)) });
  void requestPersistence();
}
