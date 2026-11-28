"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { me as sampleMe } from "@/data/people";

// Prototype state lives on the device. In M2+ these slices sync to Supabase,
// keeping the local copy as the offline-first cache.

/** localStorage can throw (private mode, blocked storage); fall back to memory. */
const memory = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      memory.set(k, v);
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      memory.delete(k);
    }
  },
};
const storage = createJSONStorage(() => safeStorage);

const uid = () => Math.random().toString(36).slice(2, 10);
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

// ---------------------------------------------------------------- Session & settings

export type Theme = "light" | "dark" | "system";
export type TextSize = "sm" | "md" | "lg" | "xl";

type SessionState = {
  status: "none" | "guest" | "user";
  email: string;
  username: string;
  displayName: string;
  interests: string[];
  follows: string[]; // "person:id" | "channel:id" | "topic:slug" | "user:handle" | "collection:id"
  settings: {
    theme: Theme;
    textSize: TextSize;
    language: string;
    autoplay: boolean;
    background: boolean;
    privateProfile: boolean;
    dataSharing: boolean;
    push: Record<string, boolean>;
    email: Record<string, boolean>;
    pushPermission: "default" | "granted" | "denied" | "unsupported";
  };
  signIn: (user: { username: string; name: string; email?: string }) => void;
  setDisplayName: (name: string) => void;
  continueAsGuest: () => void;
  signOut: () => void;
  setInterests: (slugs: string[]) => void;
  toggleFollow: (key: string) => void;
  setSetting: <K extends keyof SessionState["settings"]>(k: K, v: SessionState["settings"][K]) => void;
};

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      status: "none",
      email: "",
      username: "",
      displayName: "",
      interests: ["business", "ai", "entrepreneurship"],
      follows: ["person:alex-morgan", "person:sarah-chen", "person:alex-rivera", "channel:knowledge-lab", "channel:mindful-tech", "channel:tech-today", "topic:entrepreneurship"],
      settings: {
        theme: "system",
        textSize: "md",
        language: "English",
        autoplay: true,
        background: true,
        privateProfile: false,
        dataSharing: true,
        push: { episodes: true, guests: true, channels: true, reminders: true, community: true },
        email: { product: true },
        pushPermission: "default",
      },
      signIn: (u) => set({ status: "user", username: u.username, displayName: u.name, email: u.email ?? "" }),
      setDisplayName: (displayName) => set({ displayName }),
      continueAsGuest: () => set({ status: "guest" }),
      signOut: () => set({ status: "none", username: "", displayName: "", email: "" }),
      setInterests: (interests) => set({ interests }),
      toggleFollow: (key) => set((s) => ({ follows: toggle(s.follows, key) })),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
    }),
    { name: "pw-session", storage },
  ),
);

// ---------------------------------------------------------------- Library (My Space)

export type Note = { id: string; episodeId: string; title: string; body: string; ts?: number; createdAt: string };
export type Moment = { id: string; episodeId: string; ts: number; quote: string; createdAt: string };
export type ChecklistItem = { id: string; text: string; done: boolean };
export type Checklist = {
  id: string;
  title: string;
  description: string;
  episodeId?: string;
  icon: string;
  tint: "blue" | "green" | "purple" | "orange" | "pink" | "teal";
  due?: string;
  reminder?: string;
  items: ChecklistItem[];
};
export type Playlist = { id: string; title: string; episodeIds: string[]; isPublic: boolean; palette: string; icon: string };
export type Reminder = {
  id: string;
  title: string;
  linkType: "episode" | "checklist" | "goal";
  linkId?: string;
  date: string;
  time: string;
  repeat: "none" | "daily" | "weekly" | "monthly";
  via: "push" | "email";
  enabled: boolean;
};
export type Task = { id: string; title: string; due: string; priority: "High" | "Medium" | "Low"; done: boolean };
export type Goal = { id: string; title: string; target: number; unit: "episodes" | "takeaways" | "checklists" | "minutes"; period: "week" | "month" };

type LibraryState = {
  saved: { id: string; at: string; plays: number }[];
  savedTakeaways: string[];
  savedResources: { id: string; at: string }[];
  savedThemes: string[];
  savedVisuals: string[];
  moments: Moment[];
  notes: Note[];
  checklists: Checklist[];
  tasks: Record<string, Task[]>; // by episode
  guideDone: Record<string, string[]>; // episodeId -> "section:item"
  playlists: Playlist[];
  queue: string[];
  completedChapters: Record<string, number[]>;
  pathsStarted: string[];
  reminders: Reminder[];
  readNotifications: string[];
  history: { id: string; at: string; minutes: number }[];
  goals: Goal[];
  toggleSave: (episodeId: string) => void;
  toggleTakeaway: (id: string) => void;
  toggleResource: (id: string) => void;
  toggleTheme: (episodeId: string) => void;
  saveVisuals: (episodeId: string) => void;
  addMoment: (m: Omit<Moment, "id" | "createdAt">) => void;
  removeMoment: (id: string) => void;
  addNote: (n: Omit<Note, "id" | "createdAt">) => void;
  removeNote: (id: string) => void;
  addChecklist: (c: Omit<Checklist, "id">) => string;
  toggleChecklistItem: (checklistId: string, itemId: string) => void;
  completeChecklist: (checklistId: string) => void;
  removeChecklist: (id: string) => void;
  ensureTasks: (episodeId: string, seed: Omit<Task, "done">[]) => void;
  toggleTask: (episodeId: string, taskId: string) => void;
  addTask: (episodeId: string, t: Omit<Task, "id" | "done">) => void;
  toggleGuideItem: (episodeId: string, key: string) => void;
  addPlaylist: (title: string) => string;
  togglePlaylistEpisode: (playlistId: string, episodeId: string) => void;
  setPlaylistPublic: (playlistId: string, v: boolean) => void;
  removePlaylist: (id: string) => void;
  enqueue: (episodeId: string) => void;
  dequeue: (episodeId: string) => void;
  moveInQueue: (from: number, to: number) => void;
  toggleChapter: (episodeId: string, index: number) => void;
  startPath: (id: string) => void;
  addReminder: (r: Omit<Reminder, "id" | "enabled">) => void;
  toggleReminder: (id: string) => void;
  removeReminder: (id: string) => void;
  markRead: (ids: string[]) => void;
  addGoal: (g: Omit<Goal, "id">) => void;
  removeGoal: (id: string) => void;
};

export const useLibrary = create<LibraryState>()(
  persist(
    (set, get) => ({
      saved: [
        { id: "psychology-of-change", at: "2026-11-12", plays: 3 },
        { id: "innovation-healthcare", at: "2026-11-08", plays: 1 },
        { id: "economics-changing-world", at: "2026-11-05", plays: 2 },
        { id: "science-of-happiness", at: "2026-11-02", plays: 4 },
        { id: "ai-in-education", at: "2026-11-02", plays: 1 },
        { id: "healthy-mind", at: "2026-11-01", plays: 2 },
        { id: "climate-solutions", at: "2026-10-30", plays: 1 },
        { id: "better-habits", at: "2026-11-24", plays: 1 },
      ],
      savedTakeaways: ["future-of-ai-t1", "healthy-mind-t1", "economics-changing-world-t1", "sp-t1"],
      savedResources: [
        { id: "sp-r1", at: "2026-11-12" },
        { id: "sp-r3", at: "2026-11-08" },
        { id: "sp-r5", at: "2026-11-05" },
        { id: "sp-r6", at: "2026-11-02" },
      ],
      savedThemes: [],
      savedVisuals: [],
      moments: [
        { id: "m1", episodeId: "micro-habits", ts: 135, quote: "Start small, think big.", createdAt: "2026-11-12" },
        { id: "m2", episodeId: "climate-action-now", ts: 222, quote: "Individual actions make a difference.", createdAt: "2026-11-10" },
        { id: "m3", episodeId: "digital-wellbeing", ts: 222, quote: "Set boundaries for a healthier you.", createdAt: "2026-11-08" },
      ],
      notes: [
        { id: "n1", episodeId: "future-of-work", title: "Key points on remote work", body: "Flexibility boosts productivity when done right. Clear expectations matter more than location.", createdAt: "2026-11-28T08:00:00" },
        { id: "n2", episodeId: "startup-success-tips", title: "Marketing strategies", body: "Focus on authentic storytelling. Talk to customers before writing copy.", createdAt: "2026-11-27T10:00:00" },
        { id: "n3", episodeId: "science-of-focus", title: "Personal reminder", body: "Check the latest research on sleep and productivity.", createdAt: "2026-11-26T10:00:00" },
        { id: "n4", episodeId: "startup-playbook", title: "Key takeaway thoughts...", body: "Interview users before writing any code.", ts: 760, createdAt: "2026-12-05T12:40:00" },
        { id: "n5", episodeId: "startup-playbook", title: "Questions to explore...", body: "How do I find my first 10 interviewees?", createdAt: "2026-11-27T09:15:00" },
      ],
      checklists: [
        {
          id: "startup-validation",
          title: "Startup Validation Checklist",
          description: "Follow these steps to validate your startup idea.",
          episodeId: "startup-playbook",
          icon: "rocket",
          tint: "blue",
          due: "2026-12-15",
          reminder: "1 day before",
          items: [
            { id: "i1", text: "Identify target customer segment", done: true },
            { id: "i2", text: "Interview 10 potential customers", done: true },
            { id: "i3", text: "Identify the biggest customer problem", done: false },
            { id: "i4", text: "Create a minimum viable product", done: false },
            { id: "i5", text: "Collect initial feedback", done: false },
          ],
        },
        {
          id: "health-plan",
          title: "Health & Wellness Plan",
          description: "Small daily changes for lasting health.",
          episodeId: "healthy-mind",
          icon: "heart",
          tint: "green",
          due: "2026-12-05",
          items: [
            { id: "h1", text: "Walk 20 minutes a day", done: false },
            { id: "h2", text: "No screens after 10pm", done: false },
            { id: "h3", text: "Drink water first thing", done: false },
            { id: "h4", text: "Plan meals for the week", done: false },
            { id: "h5", text: "Two strength sessions", done: false },
            { id: "h6", text: "Weekly reflection", done: false },
          ],
        },
        {
          id: "productivity-boost",
          title: "Productivity Boost",
          description: "Focus on what matters.",
          episodeId: "deep-work",
          icon: "chart",
          tint: "purple",
          items: [
            { id: "p1", text: "Block two focus hours", done: true },
            { id: "p2", text: "Turn off notifications", done: true },
            { id: "p3", text: "Weekly review", done: true },
            { id: "p4", text: "Single-task one morning", done: true },
          ],
        },
      ],
      tasks: {},
      guideDone: { "startup-playbook": ["0:0", "1:0", "0:1"] },
      playlists: [
        { id: "pl-business", title: "Business Growth", episodeIds: ["startup-playbook", "successful-startup-2026", "scaling-sustainably", "global-startups"], isPublic: false, palette: "slate", icon: "layout" },
        { id: "pl-ai", title: "AI & Future Tech", episodeIds: ["future-of-ai", "ai-productivity", "ai-agents", "ai-in-education"], isPublic: false, palette: "blue", icon: "brain" },
        { id: "pl-health", title: "Health & Wellness", episodeIds: ["healthy-mind", "science-of-happiness", "mental-health-matters"], isPublic: false, palette: "blue", icon: "book" },
        { id: "pl-productivity", title: "Productivity Insights", episodeIds: ["deep-work", "habit-formation", "time-management", "science-of-focus"], isPublic: true, palette: "orange", icon: "lightbulb" },
        { id: "pl-mindful", title: "Mindfulness & Calm", episodeIds: ["digital-wellbeing", "connected-world"], isPublic: false, palette: "forest", icon: "leaf" },
        { id: "pl-tech", title: "Technology Trends", episodeIds: ["innovation-today", "next-frontier-tech", "future-of-ai"], isPublic: false, palette: "purple", icon: "brain" },
      ],
      queue: ["future-of-work", "mental-health-matters", "startup-success-tips", "science-of-focus", "innovation-today"],
      completedChapters: {},
      pathsStarted: [],
      reminders: [
        { id: "r1", title: 'Complete checklist: "Startup Validation Checklist"', linkType: "checklist", linkId: "startup-validation", date: "2026-11-28", time: "18:00", repeat: "none", via: "push", enabled: true },
        { id: "r2", title: "Review: The Future of Work", linkType: "episode", linkId: "future-of-work", date: "2026-11-29", time: "09:00", repeat: "none", via: "push", enabled: true },
        { id: "r3", title: "Set monthly learning goals", linkType: "goal", date: "2026-12-01", time: "09:00", repeat: "monthly", via: "push", enabled: true },
      ],
      readNotifications: [],
      history: [
        { id: "psychology-of-change", at: "2026-11-23", minutes: 14 },
        { id: "better-habits", at: "2026-11-24", minutes: 8 },
        { id: "future-of-ai", at: "2026-11-25", minutes: 10 },
        { id: "healthy-mind", at: "2026-11-26", minutes: 18 },
        { id: "deep-work", at: "2026-11-27", minutes: 7 },
        { id: "startup-playbook", at: "2026-11-28", minutes: 16 },
      ],
      goals: [
        { id: "g1", title: "Listen to 8 episodes", target: 8, unit: "episodes", period: "month" },
        { id: "g2", title: "Save 10 takeaways", target: 10, unit: "takeaways", period: "month" },
      ],

      toggleSave: (id) =>
        set((s) => ({
          saved: s.saved.some((x) => x.id === id) ? s.saved.filter((x) => x.id !== id) : [{ id, at: today(), plays: 0 }, ...s.saved],
        })),
      toggleTakeaway: (id) => set((s) => ({ savedTakeaways: toggle(s.savedTakeaways, id) })),
      toggleResource: (id) =>
        set((s) => ({
          savedResources: s.savedResources.some((x) => x.id === id)
            ? s.savedResources.filter((x) => x.id !== id)
            : [{ id, at: today() }, ...s.savedResources],
        })),
      toggleTheme: (id) => set((s) => ({ savedThemes: toggle(s.savedThemes, id) })),
      saveVisuals: (id) => set((s) => ({ savedVisuals: s.savedVisuals.includes(id) ? s.savedVisuals : [...s.savedVisuals, id] })),
      addMoment: (m) => set((s) => ({ moments: [{ ...m, id: uid(), createdAt: today() }, ...s.moments] })),
      removeMoment: (id) => set((s) => ({ moments: s.moments.filter((m) => m.id !== id) })),
      addNote: (n) => set((s) => ({ notes: [{ ...n, id: uid(), createdAt: new Date().toISOString() }, ...s.notes] })),
      removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),
      addChecklist: (c) => {
        const id = uid();
        set((s) => ({ checklists: [{ ...c, id }, ...s.checklists] }));
        return id;
      },
      toggleChecklistItem: (cid, iid) =>
        set((s) => ({
          checklists: s.checklists.map((c) =>
            c.id !== cid ? c : { ...c, items: c.items.map((i) => (i.id === iid ? { ...i, done: !i.done } : i)) },
          ),
        })),
      completeChecklist: (cid) =>
        set((s) => ({
          checklists: s.checklists.map((c) => (c.id !== cid ? c : { ...c, items: c.items.map((i) => ({ ...i, done: true })) })),
        })),
      removeChecklist: (id) => set((s) => ({ checklists: s.checklists.filter((c) => c.id !== id) })),
      ensureTasks: (eid, seed) => {
        if (get().tasks[eid]) return;
        set((s) => ({ tasks: { ...s.tasks, [eid]: seed.map((t, i) => ({ ...t, done: eid === "startup-playbook" && i === 0 })) } }));
      },
      toggleTask: (eid, tid) =>
        set((s) => ({ tasks: { ...s.tasks, [eid]: (s.tasks[eid] ?? []).map((t) => (t.id === tid ? { ...t, done: !t.done } : t)) } })),
      addTask: (eid, t) => set((s) => ({ tasks: { ...s.tasks, [eid]: [...(s.tasks[eid] ?? []), { ...t, id: uid(), done: false }] } })),
      toggleGuideItem: (eid, key) => set((s) => ({ guideDone: { ...s.guideDone, [eid]: toggle(s.guideDone[eid] ?? [], key) } })),
      addPlaylist: (title) => {
        const id = uid();
        set((s) => ({ playlists: [{ id, title, episodeIds: [], isPublic: false, palette: "blue", icon: "audio" }, ...s.playlists] }));
        return id;
      },
      togglePlaylistEpisode: (pid, eid) =>
        set((s) => ({ playlists: s.playlists.map((p) => (p.id !== pid ? p : { ...p, episodeIds: toggle(p.episodeIds, eid) })) })),
      setPlaylistPublic: (pid, v) => set((s) => ({ playlists: s.playlists.map((p) => (p.id !== pid ? p : { ...p, isPublic: v })) })),
      removePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
      enqueue: (eid) => set((s) => ({ queue: s.queue.includes(eid) ? s.queue : [...s.queue, eid] })),
      dequeue: (eid) => set((s) => ({ queue: s.queue.filter((x) => x !== eid) })),
      moveInQueue: (from, to) =>
        set((s) => {
          const q = [...s.queue];
          const [x] = q.splice(from, 1);
          q.splice(to, 0, x);
          return { queue: q };
        }),
      toggleChapter: (eid, i) =>
        set((s) => {
          const cur = s.completedChapters[eid] ?? [];
          return { completedChapters: { ...s.completedChapters, [eid]: cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i] } };
        }),
      startPath: (id) => set((s) => ({ pathsStarted: s.pathsStarted.includes(id) ? s.pathsStarted : [...s.pathsStarted, id] })),
      addReminder: (r) => set((s) => ({ reminders: [...s.reminders, { ...r, id: uid(), enabled: true }] })),
      toggleReminder: (id) => set((s) => ({ reminders: s.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)) })),
      removeReminder: (id) => set((s) => ({ reminders: s.reminders.filter((r) => r.id !== id) })),
      markRead: (ids) => set((s) => ({ readNotifications: Array.from(new Set([...s.readNotifications, ...ids])) })),
      addGoal: (g) => set((s) => ({ goals: [...s.goals, { ...g, id: uid() }] })),
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),
    }),
    { name: "pw-library", storage, version: 1 },
  ),
);

function today() {
  return new Date().toISOString().slice(0, 10);
}

// ---------------------------------------------------------------- Player (not persisted except position)

type PlayerState = {
  episodeId: string | null;
  position: number;
  duration: number;
  playing: boolean;
  rate: number;
  expanded: boolean;
  play: (episodeId: string, durationSec: number, at?: number) => void;
  toggle: () => void;
  pause: () => void;
  seek: (sec: number) => void;
  skip: (delta: number) => void;
  setRate: (r: number) => void;
  setExpanded: (v: boolean) => void;
  tick: (dt: number) => void;
  close: () => void;
};

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => ({
      episodeId: null,
      position: 0,
      duration: 0,
      playing: false,
      rate: 1,
      expanded: false,
      play: (episodeId, duration, at) => {
        const s = get();
        const same = s.episodeId === episodeId;
        set({ episodeId, duration, playing: true, position: at ?? (same ? s.position : 0) });
      },
      toggle: () => set((s) => ({ playing: s.episodeId ? !s.playing : false })),
      pause: () => set({ playing: false }),
      seek: (sec) => set((s) => ({ position: Math.min(Math.max(0, sec), s.duration) })),
      skip: (d) => set((s) => ({ position: Math.min(Math.max(0, s.position + d), s.duration) })),
      setRate: (rate) => set({ rate }),
      setExpanded: (expanded) => set({ expanded }),
      tick: (dt) =>
        set((s) => {
          if (!s.playing) return s;
          const next = s.position + dt * s.rate;
          if (next >= s.duration) return { position: s.duration, playing: false };
          return { position: next };
        }),
      close: () => set({ episodeId: null, playing: false, position: 0, expanded: false }),
    }),
    { name: "pw-player", storage, partialize: (s) => ({ episodeId: s.episodeId, position: s.position, duration: s.duration, rate: s.rate }) },
  ),
);

// ---------------------------------------------------------------- Transient UI

type Toast = { id: string; text: string };
type UIState = {
  toasts: Toast[];
  gate: string | null; // reason shown in the sign-up prompt
  share: { title: string; subtitle?: string; quote?: string; url: string } | null;
  report: string | null;
  lastTab: "home" | "explore" | "myspace" | "community" | "profile";
  toast: (text: string) => void;
  dismiss: (id: string) => void;
  openGate: (reason: string) => void;
  closeGate: () => void;
  openShare: (s: UIState["share"]) => void;
  closeShare: () => void;
  openReport: (what: string) => void;
  closeReport: () => void;
  setLastTab: (t: UIState["lastTab"]) => void;
};

export const useUI = create<UIState>()((set) => ({
  toasts: [],
  gate: null,
  share: null,
  report: null,
  lastTab: "home",
  toast: (text) => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts, { id, text }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2400);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  openGate: (gate) => set({ gate }),
  closeGate: () => set({ gate: null }),
  openShare: (share) => set({ share }),
  closeShare: () => set({ share: null }),
  openReport: (report) => set({ report }),
  closeReport: () => set({ report: null }),
  setLastTab: (lastTab) => set({ lastTab }),
}));

/**
 * Guest gating: returns a guard. `guard("save episodes", () => ...)` runs the action for
 * signed-in users and opens the sign-up prompt for guests.
 */
export function useGuard() {
  const status = useSession((s) => s.status);
  const openGate = useUI((s) => s.openGate);
  return (reason: string, action: () => void) => {
    if (status === "user") action();
    else openGate(reason);
  };
}

/** The signed-in listener's profile: sample profile fields with the real username and name. */
export function useMe() {
  const username = useSession((s) => s.username);
  const displayName = useSession((s) => s.displayName);
  const email = useSession((s) => s.email);
  return { ...sampleMe, handle: username || sampleMe.handle, name: displayName || sampleMe.name, email };
}
