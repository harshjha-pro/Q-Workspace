// Domain types. They mirror the planned Supabase schema so fixtures can be swapped for queries later.

export type Tint = "blue" | "green" | "pink" | "purple" | "orange" | "teal" | "amber";

/** Key into the icon registry (src/components/icon.tsx). Keeps data serializable. */
export type IconKey = string;

export type CoverArt = {
  /** Gradient palette name, see src/components/ui/cover.tsx */
  palette: "navy" | "blue" | "purple" | "teal" | "orange" | "green" | "pink" | "sunset" | "forest" | "slate";
  icon: IconKey;
  /** Optional short wordmark printed on the art, e.g. a show name */
  label?: string;
};

export type Topic = {
  slug: string;
  name: string;
  icon: IconKey;
  tint: Tint;
  description: string;
  episodeCount: number;
  contentHours: number;
  cover: CoverArt;
  subtopics: { slug: string; name: string; episodes: number; icon: IconKey; tint: Tint }[];
};

export type Person = {
  id: string;
  name: string;
  role: string;
  verified?: boolean;
  tint: Tint;
  bio: string;
  quote?: string;
  expertise: string[];
  timeline: { period: string; title: string; org: string }[];
  education?: { school: string; degree: string };
  links: { label: string; kind: "website" | "profile" }[];
  sources: { name: string; verified: boolean }[];
  lastVerified: string;
  relatedIds: string[];
};

export type Channel = {
  id: string;
  name: string;
  tagline: string;
  about: string;
  followers: number;
  verified?: boolean;
  topics: string[];
  hostId?: string;
  cover: CoverArt;
};

export type Chapter = { start: number; title: string; description: string };
export type Takeaway = { id: string; text: string; ts: number };
export type Term = { term: string; definition: string; ts: number };
export type Quote = { text: string; speaker: string; ts: number };
export type ResourceType = "book" | "tool" | "website" | "article" | "course";
export type Resource = {
  id: string;
  type: ResourceType;
  title: string;
  by: string;
  description: string;
  palette: CoverArt["palette"];
  icon: IconKey;
};

/** Diagram data drawn by the app (never uploaded images). */
export type MindMap = { center: string; nodes: { label: string; icon: IconKey; tint: Tint }[] };
export type ConceptMap = { root: string; children: string[]; result: string };
export type ProcessDiagram = { steps: string[] };

export type StatsBlock = {
  key: { value: number; suffix: string; caption: string; source: string; year: number };
  bars: { title: string; source: string; year: number; data: { label: string; value: number }[] };
  trend: { title: string; value: string; caption: string; source: string; year: number; points: number[] };
};

export type GuideSection = { title: string; items: string[]; tip: string };
export type Guide = { title: string; sections: GuideSection[] };
export type ActionTask = { id: string; title: string; due: string; priority: "High" | "Medium" | "Low" };

export type Episode = {
  id: string;
  number?: number;
  title: string;
  channelId: string;
  hostIds: string[];
  guestIds: string[];
  topic: string;
  durationMin: number;
  publishedAt: string; // ISO date
  cover: CoverArt;
  views: number;
  saves: number;
  trending?: boolean;
  featured?: boolean;
  upcoming?: boolean;
  about: string;
  learn: string[];
  leadTakeaway: string;
  summary: string;
  keyPoints: string[];
  takeaways: Takeaway[];
  chapters: Chapter[];
  themes: { word: string; weight: 1 | 2 | 3; tint: Tint }[];
  themeTitle: string;
  themeInsight: string;
  mindMap: MindMap;
  conceptMap: ConceptMap;
  process: ProcessDiagram;
  terms: Term[];
  stats: StatsBlock;
  resources: Resource[];
  quotes: Quote[];
  questions: string[];
  guide: Guide;
  actionPlan: { title: string; tasks: ActionTask[] };
};

export type LearningPath = {
  id: string;
  title: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  topic: string;
  summary: string;
  durationMin: number;
  episodeIds: string[];
  learn: string[];
  cover: CoverArt;
};

export type CommunityUser = {
  handle: string;
  name: string;
  tagline: string;
  tint: Tint;
  verified?: boolean;
  followers: number;
  following: number;
  collections: number;
};
