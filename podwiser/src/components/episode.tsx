"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, BookmarkCheck, Share2, MoreVertical, Headphones, Clock, Flame } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { getEpisode } from "@/data/episodes";
import { channels, people } from "@/data/people";
import { compact, cn, date } from "@/lib/format";
import { useGuard, useLibrary, usePlayer, useUI } from "@/lib/store";
import type { Episode } from "@/lib/types";
import { Cover, IconButton, PlayCircle, Tag } from "@/components/ui";
import { Header } from "@/components/chrome";
import { usePlay } from "@/components/player";

export const channelOf = (e: Episode) => channels.find((c) => c.id === e.channelId);
export const personName = (id: string) => people.find((p) => p.id === id)?.name ?? id;

export function useEpisodeOr404(id: string) {
  return getEpisode(id);
}

// ---------------------------------------------------------------- Actions

export function SaveButton({ episodeId, tone = "plain" }: { episodeId: string; tone?: "plain" | "onDark" | "soft" }) {
  const saved = useLibrary((s) => s.saved.some((x) => x.id === episodeId));
  const toggleSave = useLibrary((s) => s.toggleSave);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  return (
    <IconButton
      label={saved ? "Remove from saved" : "Save episode"}
      tone={tone}
      aria-pressed={saved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        guard("save episodes to My Space", () => {
          toggleSave(episodeId);
          toast(saved ? "Removed from Saved Episodes" : "Saved to My Space");
        });
      }}
    >
      {saved ? <BookmarkCheck className="fill-current" /> : <Bookmark />}
    </IconButton>
  );
}

export function ShareButton({ title, subtitle, url, quote, tone = "plain", label = "Share" }: { title: string; subtitle?: string; url: string; quote?: string; tone?: "plain" | "onDark" | "soft"; label?: string }) {
  const openShare = useUI((s) => s.openShare);
  return (
    <IconButton label={label} tone={tone} onClick={() => openShare({ title, subtitle, url, quote })}>
      <Share2 />
    </IconButton>
  );
}

export function EpisodePlay({ episode, size = 40, tone = "brand" as const }: { episode: Episode; size?: number; tone?: "brand" | "white" | "soft" }) {
  const play = usePlay();
  const playing = usePlayer((s) => s.episodeId === episode.id && s.playing);
  const toggle = usePlayer((s) => s.toggle);
  const current = usePlayer((s) => s.episodeId === episode.id);
  return <PlayCircle size={size} tone={tone} playing={playing} label={`Play ${episode.title}`} onClick={() => (current ? toggle() : play(episode.id))} />;
}

// ---------------------------------------------------------------- Cards

export function EpisodeRow({ episode, meta, right, quote, className }: { episode: Episode; meta?: ReactNode; right?: ReactNode; quote?: string; className?: string }) {
  const ch = channelOf(episode);
  // Stretched-link pattern: the whole row is clickable, but buttons stay outside the <a>.
  return (
    <div className={cn("relative flex items-center gap-3.5 py-2.5", className)}>
      <Cover art={episode.cover} className="h-[4.5rem] w-[4.5rem]" rounded="rounded-xl" />
      <div className="min-w-0 flex-1">
        <Link href={`/episode/${episode.id}`} className="line-clamp-2 font-bold leading-snug after:absolute after:inset-0">
          {episode.title}
        </Link>
        {quote && <p className="mt-0.5 line-clamp-2 text-sm text-muted">&ldquo;{quote}&rdquo;</p>}
        <p className="mt-0.5 truncate text-sm text-muted">{ch?.name}</p>
        <p className="mt-0.5 text-xs text-subtle">{meta ?? <>{episode.durationMin} min · {date(episode.publishedAt, { year: false })}</>}</p>
      </div>
      <div className="relative z-10 flex items-center">{right ?? <EpisodePlay episode={episode} size={38} tone="soft" />}</div>
    </div>
  );
}

export function EpisodeTile({ episode }: { episode: Episode }) {
  return (
    <Link href={`/episode/${episode.id}`} className="block w-40 shrink-0">
      <Cover art={episode.cover} className="aspect-square w-40" rounded="rounded-2xl" iconClass="h-1/3 w-1/3" />
      <p className="mt-2 line-clamp-2 text-sm font-bold leading-snug">{episode.title}</p>
      <p className="mt-0.5 text-xs text-muted">{episode.durationMin} min · {channelOf(episode)?.name}</p>
    </Link>
  );
}

export function HeroCard({ episode }: { episode: Episode }) {
  return (
    <div className="relative overflow-hidden rounded-3xl shadow-[var(--shadow-card)]">
      <Cover art={episode.cover} className="h-48 w-full" rounded="rounded-none" iconClass="h-24 w-24 opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      {episode.trending && (
        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#0e1b33]">
          <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" /> Trending
        </span>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
        <div className="min-w-0">
          <Link href={`/episode/${episode.id}`} className="block text-xl font-extrabold leading-tight after:absolute after:inset-0">
            {episode.title}
          </Link>
          <p className="mt-1 text-sm text-white/85">{episode.durationMin} min · Key Takeaways</p>
          <p className="mt-1 line-clamp-1 text-sm italic text-white/85">&ldquo;{episode.leadTakeaway}&rdquo;</p>
        </div>
        <div className="relative z-10">
          <EpisodePlay episode={episode} size={48} tone="white" />
        </div>
      </div>
    </div>
  );
}

/** What each episode offers, shown on result cards (plan §5.3). */
export function ContentIndicators({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {["Summary", "Chapters", "Takeaways", "Visuals", "Analysis"].map((x) => (
        <Tag key={x} tone="neutral">
          {x}
        </Tag>
      ))}
    </div>
  );
}

export function EpisodeMeta({ episode }: { episode: Episode }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted">
      <Headphones className="h-4 w-4" /> {episode.durationMin} min <span>·</span> {date(episode.publishedAt)}
      <span>·</span> <Clock className="h-4 w-4" /> {compact(episode.views)} views
    </p>
  );
}

// ---------------------------------------------------------------- Episode page chrome

export const EPISODE_TABS = [
  { slug: "", label: "Overview" },
  { slug: "theme", label: "Theme" },
  { slug: "summary", label: "Summary" },
  { slug: "chapters", label: "Chapters" },
  { slug: "visuals", label: "Visuals" },
  { slug: "terms", label: "Key Terms" },
  { slug: "stats", label: "Stats" },
  { slug: "resources", label: "Resources" },
  { slug: "action", label: "Take Action" },
  { slug: "discussion", label: "Discussion" },
];

/** Scrollable tab strip (default #3 in the plan: more sections than fit). */
export function EpisodeTabs({ id }: { id: string }) {
  const path = usePathname();
  const base = `/episode/${id}`;
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el && ref.current) ref.current.scrollLeft = el.offsetLeft - ref.current.clientWidth / 2 + el.clientWidth / 2;
  }, [path]);
  return (
    <nav aria-label="Episode sections" className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 border-b border-border bg-surface">
      <ul ref={ref} className="no-scrollbar flex gap-6 overflow-x-auto px-5">
        {EPISODE_TABS.map((t) => {
          const href = t.slug ? `${base}/${t.slug}` : base;
          const on = t.slug ? path.startsWith(href) : path === base;
          return (
            <li key={t.slug} className="shrink-0">
              <Link
                href={href}
                replace
                scroll={false}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative block py-3 text-[0.95rem] font-semibold",
                  on ? "text-brand after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-brand" : "text-muted",
                )}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Dark navy header used inside an episode (default #4). */
export function EpisodeHeader({ episode, title, save = true, extra }: { episode: Episode; title?: string; save?: boolean; extra?: ReactNode }) {
  return (
    <Header
      variant="dark"
      backHref="/home"
      title={title ?? episode.title}
      actions={
        <>
          {extra}
          {save && <SaveButton episodeId={episode.id} tone="onDark" />}
          <ShareButton tone="onDark" title={episode.title} subtitle={channelOf(episode)?.name} url={`/episode/${episode.id}`} />
        </>
      }
    />
  );
}

export function NotFound({ what = "episode" }: { what?: string }) {
  return (
    <div className="p-10 text-center">
      <p className="text-lg font-bold">This {what} could not be found.</p>
      <Link href="/home" className="mt-3 inline-block font-semibold text-brand">
        Go home
      </Link>
    </div>
  );
}

export function MoreButton({ label = "More options", onClick }: { label?: string; onClick?: () => void }) {
  return (
    <IconButton
      label={label}
      className="h-8 w-8"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick?.();
      }}
    >
      <MoreVertical className="text-muted" />
    </IconButton>
  );
}
