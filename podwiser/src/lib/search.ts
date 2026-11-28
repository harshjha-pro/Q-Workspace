import { published } from "@/data/episodes";
import { channels, people } from "@/data/people";
import { topics } from "@/data/topics";
import type { Episode } from "@/lib/types";

// Client-side stand-in for the planned Postgres full-text + pg_trgm search (M5).
// Same contract: query + filters + sort in, ranked episodes out.

export type Sort = "relevant" | "popular" | "saved" | "newest" | "oldest" | "shortest" | "longest" | "featured";
export type Filters = { topic?: string; duration?: "short" | "medium" | "long"; content?: string[] };

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\w\s]/g, " ");

/** Small edit-distance check for typo tolerance on single words. */
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return true;
  let edits = 0;
  for (let i = 0, j = 0; i < a.length || j < b.length; ) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return true;
}

const SYNONYMS: Record<string, string[]> = {
  ai: ["artificial", "intelligence", "machine"],
  startup: ["startups", "founder", "entrepreneurship"],
  habit: ["habits", "routine"],
  health: ["wellness", "wellbeing"],
  money: ["finance", "investing"],
};

function haystack(e: Episode) {
  const ch = channels.find((c) => c.id === e.channelId)?.name ?? "";
  const names = [...e.hostIds, ...e.guestIds].map((id) => people.find((p) => p.id === id)?.name ?? "").join(" ");
  const topic = topics.find((t) => t.slug === e.topic)?.name ?? "";
  return norm(
    [e.title, ch, names, topic, e.about, e.summary, e.keyPoints.join(" "), e.takeaways.map((t) => t.text).join(" "), e.quotes.map((q) => q.text).join(" "), e.terms.map((t) => t.term).join(" "), e.resources.map((r) => r.title).join(" ")].join(" "),
  );
}

export function searchEpisodes(q: string, filters: Filters, sort: Sort) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const expanded = words.flatMap((w) => [w, ...(SYNONYMS[w] ?? [])]);
  let list = published.map((e) => {
    if (!words.length) return { e, score: 1 };
    const hay = haystack(e);
    const tokens = hay.split(/\s+/);
    let score = 0;
    for (const w of expanded) {
      if (norm(e.title).includes(w)) score += 5;
      if (hay.includes(w)) score += 2;
      else if (w.length > 3 && tokens.some((t) => near(t, w))) score += 1;
    }
    return { e, score };
  });
  list = list.filter((x) => x.score > 0);
  if (filters.topic) list = list.filter((x) => x.e.topic === filters.topic);
  if (filters.duration === "short") list = list.filter((x) => x.e.durationMin < 30);
  if (filters.duration === "medium") list = list.filter((x) => x.e.durationMin >= 30 && x.e.durationMin <= 45);
  if (filters.duration === "long") list = list.filter((x) => x.e.durationMin > 45);

  const by: Record<Sort, (a: Episode, b: Episode) => number> = {
    relevant: () => 0,
    popular: (a, b) => b.views - a.views,
    saved: (a, b) => b.saves - a.saves,
    newest: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
    oldest: (a, b) => a.publishedAt.localeCompare(b.publishedAt),
    shortest: (a, b) => a.durationMin - b.durationMin,
    longest: (a, b) => b.durationMin - a.durationMin,
    featured: (a, b) => Number(!!b.featured) - Number(!!a.featured),
  };
  return list.sort((a, b) => (sort === "relevant" ? b.score - a.score : by[sort](a.e, b.e))).map((x) => x.e);
}

/** Autocomplete across episodes, topics, people and channels. */
export function suggest(q: string) {
  const n = norm(q).trim();
  if (n.length < 2) return [];
  const out: { label: string; kind: string; href: string }[] = [];
  topics.filter((t) => norm(t.name).includes(n)).slice(0, 3).forEach((t) => out.push({ label: t.name, kind: "Topic", href: `/explore/topic/${t.slug}` }));
  people.filter((p) => norm(p.name).includes(n)).slice(0, 3).forEach((p) => out.push({ label: p.name, kind: "Guest", href: `/people/${p.id}` }));
  channels.filter((c) => norm(c.name).includes(n)).slice(0, 2).forEach((c) => out.push({ label: c.name, kind: "Channel", href: `/channel/${c.id}` }));
  published.filter((e) => norm(e.title).includes(n)).slice(0, 4).forEach((e) => out.push({ label: e.title, kind: "Episode", href: `/episode/${e.id}` }));
  return out.slice(0, 8);
}

export const trendingSearches = ["AI agents", "Startup validation", "Habits", "Focus", "Fundraising", "Mental health"];
