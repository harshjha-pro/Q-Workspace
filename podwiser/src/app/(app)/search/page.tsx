"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Clock, LayoutGrid, List, Search, SlidersHorizontal, TrendingUp, X } from "lucide-react";
import { Page } from "@/components/chrome";
import { ContentIndicators, SaveButton, channelOf } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Chip, Cover, Empty, IconButton, Select, Tag } from "@/components/ui";
import { getTopic, primaryTopicSlugs } from "@/data/topics";
import { cn, date } from "@/lib/format";
import { searchEpisodes, suggest, trendingSearches, type Filters, type Sort } from "@/lib/search";

const RECENT_KEY = "pw-recent-searches";
const readRecent = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
};
const writeRecent = (v: string[]) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};

const SORTS: { value: Sort; label: string }[] = [
  { value: "relevant", label: "Most relevant" },
  { value: "popular", label: "Most popular" },
  { value: "saved", label: "Most saved" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "shortest", label: "Shortest" },
  { value: "longest", label: "Longest" },
];

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [submitted, setSubmitted] = useState(params.get("q") ?? "");
  const [sort, setSort] = useState<Sort>((params.get("sort") as Sort) || "relevant");
  const [filters, setFilters] = useState<Filters>({ topic: params.get("topic") ?? undefined });
  const [view, setView] = useState<"list" | "grid">("list");
  const [showFilters, setShowFilters] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => setRecent(readRecent()), []);

  const browsing = !!(submitted || params.get("sort") || filters.topic);
  const results = useMemo(() => searchEpisodes(submitted, filters, sort), [submitted, filters, sort]);
  const suggestions = q && q !== submitted ? suggest(q) : [];
  const activeFilters = [filters.topic && getTopic(filters.topic)?.name, filters.duration].filter(Boolean) as string[];

  const run = (text: string) => {
    setQ(text);
    setSubmitted(text);
    if (text.trim()) {
      const next = [text, ...recent.filter((r) => r !== text)].slice(0, 6);
      setRecent(next);
      writeRecent(next);
    }
  };

  return (
    <Page>
      <header className="pt-safe sticky top-0 z-30 bg-bg/95 px-3 pb-3 backdrop-blur">
        <form
          className="flex h-14 items-center gap-1"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            run(q);
          }}
        >
          <IconButton label="Back" onClick={() => router.back()}>
            <ArrowLeft />
          </IconButton>
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" />
            <input
              autoFocus
              type="text"
              enterKeyHint="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Episodes, guests, topics, quotes…"
              aria-label="Search"
              className="h-12 w-full rounded-full border border-border bg-surface pl-11 pr-10 outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
            {q && (
              <button type="button" aria-label="Clear search" onClick={() => run("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-subtle">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </form>
        {suggestions.length > 0 && (
          <ul className="mt-1 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-pop)]">
            {suggestions.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-surface-2">
                  <span className="truncate font-medium">{s.label}</span>
                  <Tag tone="neutral">{s.kind}</Tag>
                </Link>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => run(q)} className="w-full px-4 py-3 text-left font-semibold text-brand hover:bg-surface-2">
                Search for “{q}”
              </button>
            </li>
          </ul>
        )}
      </header>

      <div className="px-5">
        {!browsing ? (
          <>
            {recent.length > 0 && (
              <section className="mt-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold">Recent searches</h2>
                  <button
                    type="button"
                    className="text-sm font-semibold text-brand"
                    onClick={() => {
                      setRecent([]);
                      writeRecent([]);
                    }}
                  >
                    Clear
                  </button>
                </div>
                <ul className="mt-2">
                  {recent.map((r) => (
                    <li key={r}>
                      <button type="button" onClick={() => run(r)} className="flex w-full items-center gap-3 py-2.5 text-left">
                        <Clock className="h-5 w-5 text-subtle" /> {r}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="mt-5">
              <h2 className="font-bold">Trending searches</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {trendingSearches.map((t) => (
                  <Chip key={t} onClick={() => run(t)}>
                    <TrendingUp /> {t}
                  </Chip>
                ))}
              </div>
            </section>
            <section className="mt-6">
              <h2 className="font-bold">Suggested topics</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {primaryTopicSlugs.slice(0, 8).map((s) => (
                  <Chip key={s} onClick={() => setFilters({ topic: s })}>
                    {getTopic(s)!.name}
                  </Chip>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <Button variant="soft" size="sm" onClick={() => setShowFilters(true)}>
                <SlidersHorizontal /> Filters{activeFilters.length ? ` (${activeFilters.length})` : ""}
              </Button>
              <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by" compact className="flex-1">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
              <IconButton label={view === "list" ? "Grid view" : "List view"} tone="soft" className="h-9 w-9" onClick={() => setView(view === "list" ? "grid" : "list")}>
                {view === "list" ? <LayoutGrid /> : <List />}
              </IconButton>
            </div>
            {activeFilters.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {activeFilters.map((f) => (
                  <Tag key={f}>{f}</Tag>
                ))}
                <button type="button" className="text-xs font-semibold text-muted" onClick={() => setFilters({})}>
                  Clear all
                </button>
              </div>
            )}
            <p className="mt-4 text-sm text-muted">
              {results.length} {results.length === 1 ? "episode" : "episodes"}
              {submitted && <> for “{submitted}”</>}
            </p>
            {results.length === 0 ? (
              <Empty icon="sparkles" title="No episodes found">
                Try a different word, or remove a filter.
              </Empty>
            ) : view === "list" ? (
              <ul className="mt-2 space-y-3">
                {results.map((e) => (
                  <li key={e.id}>
                    <div className="relative rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                      <div className="flex gap-3">
                        <Cover art={e.cover} className="h-20 w-20" rounded="rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <Link href={`/episode/${e.id}`} className="line-clamp-2 font-bold leading-snug after:absolute after:inset-0">
                              {e.title}
                            </Link>
                            <span className="relative z-10">
                              <SaveButton episodeId={e.id} />
                            </span>
                          </div>
                          <p className="truncate text-sm text-muted">{channelOf(e)?.name}</p>
                          <p className="text-xs text-subtle">
                            {e.durationMin} min · {date(e.publishedAt)} · {getTopic(e.topic)?.name}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm">&ldquo;{e.leadTakeaway}&rdquo;</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <ContentIndicators />
                        {e.trending && <Tag tone="warning">Trending</Tag>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="mt-2 grid grid-cols-2 gap-3">
                {results.map((e) => (
                  <li key={e.id}>
                    <div className="relative">
                      <div className="relative">
                        <Cover art={e.cover} className="aspect-square w-full" iconClass="h-1/3 w-1/3" />
                        <span className="absolute bottom-1.5 right-1.5 z-10 rounded-full bg-white/90 text-[#0e1b33]">
                          <SaveButton episodeId={e.id} />
                        </span>
                      </div>
                      <Link href={`/episode/${e.id}`} className="mt-2 line-clamp-2 text-sm font-bold after:absolute after:inset-0">
                        {e.title}
                      </Link>
                      <p className="text-xs text-muted">
                        {e.durationMin} min · {channelOf(e)?.name}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      <Sheet open={showFilters} onClose={() => setShowFilters(false)} title="Filters">
        <p className="mb-2 text-sm font-semibold text-muted">Category</p>
        <div className="flex flex-wrap gap-2">
          {primaryTopicSlugs.map((s) => (
            <Chip key={s} active={filters.topic === s} onClick={() => setFilters((f) => ({ ...f, topic: f.topic === s ? undefined : s }))}>
              {getTopic(s)!.name}
            </Chip>
          ))}
        </div>
        <p className="mb-2 mt-5 text-sm font-semibold text-muted">Duration</p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["short", "Under 30 min"],
              ["medium", "30–45 min"],
              ["long", "Over 45 min"],
            ] as const
          ).map(([v, l]) => (
            <Chip key={v} active={filters.duration === v} onClick={() => setFilters((f) => ({ ...f, duration: f.duration === v ? undefined : v }))}>
              {l}
            </Chip>
          ))}
        </div>
        <p className="mb-2 mt-5 text-sm font-semibold text-muted">Has content</p>
        <div className={cn("flex flex-wrap gap-2")}>
          {["Summary", "Chapters", "Infographics", "Critical analysis"].map((c) => (
            <Chip key={c} active>
              {c}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-subtle">Every published episode currently includes all editorial content.</p>
        <Button block className="mt-6" onClick={() => setShowFilters(false)}>
          Show {results.length} episodes
        </Button>
      </Sheet>
    </Page>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}
