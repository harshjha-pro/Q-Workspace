"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { Page } from "@/components/chrome";
import { Icon } from "@/components/icon";
import { BellLink, BrowseTile, MeAvatar, VIVID } from "@/components/shelf";
import { MoodButton } from "@/components/sound";
import { Cover } from "@/components/ui";
import { learningPaths, published } from "@/data/episodes";
import { topics, trendingTopicTiles } from "@/data/topics";
import { useSound } from "@/lib/sound";
import type { CoverArt } from "@/lib/types";

/** Explore, modelled on Spotify Search: search bar, "Discover something new", Browse all. */
export default function Explore() {
  const openSheet = useSound((s) => s.openSheet);
  const newest = [...published].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const popular = [...published].sort((a, b) => b.views - a.views);
  const featured = published.find((e) => e.featured)!;
  const firstFor = (slug: string): CoverArt | undefined => published.find((e) => e.topic === slug)?.cover;

  const discover = [
    { tag: "#startups", slug: "entrepreneurship", art: { palette: "sunset", icon: "rocket" } as CoverArt },
    { tag: "#ai", slug: "ai", art: { palette: "purple", icon: "brain" } as CoverArt },
    { tag: "#habits", slug: "self-improvement", art: { palette: "forest", icon: "sprout" } as CoverArt },
    ...trendingTopicTiles.map((t) => ({ tag: `#${t.title.toLowerCase().replace(/\s+/g, "")}`, slug: t.slug, art: { palette: t.palette, icon: t.icon } as CoverArt })),
  ];

  const special = [
    { title: "Background Sounds", color: "#0D73EC", icon: "headphones", onClick: openSheet },
    { title: "Learning Paths", color: "#148A08", href: "/explore/paths", art: learningPaths[0].cover },
    { title: "New Releases", color: "#8D67AB", href: "/search?sort=newest", art: newest[0].cover },
    { title: "Trending", color: "#E8115B", href: "/search?sort=popular", art: popular[0].cover },
    { title: "Editor's Picks", color: "#BA5D07", href: "/search?sort=featured", art: featured.cover },
    { title: "Guests & Shows", color: "#477D95", href: "/explore/people", icon: "users" },
  ];

  return (
    <Page>
      <header className="pt-safe sticky top-0 z-30 bg-white/95 backdrop-blur">
        <div className="flex h-16 items-center gap-3 px-4">
          <MeAvatar />
          <h1 className="flex-1 text-[1.6rem] font-extrabold tracking-tight">Explore</h1>
          <MoodButton />
          <BellLink />
        </div>
        <div className="px-4 pb-3">
          <Link href="/search" className="flex h-12 items-center gap-3 rounded-lg bg-surface-3 px-4 font-semibold text-muted">
            <Search className="h-6 w-6 text-text" strokeWidth={2.4} />
            What do you want to learn about?
          </Link>
        </div>
      </header>

      <section className="mt-3">
        <h2 className="px-5 text-lg font-extrabold tracking-tight">Discover something new</h2>
        <div className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5">
          {discover.map((d) => (
            <Link key={d.tag} href={`/explore/topic/${d.slug}`} className="relative aspect-[9/15] w-[7.5rem] shrink-0 snap-start overflow-hidden rounded-lg">
              <Cover art={d.art} className="absolute inset-0 h-full w-full" rounded="rounded-none" iconClass="h-12 w-12 -translate-y-6" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
              <span className="absolute bottom-2.5 left-2.5 text-sm font-bold text-white">{d.tag}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-7 px-5">
        <h2 className="text-lg font-extrabold tracking-tight">Browse all</h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {special.map((t) => (
            <BrowseTile key={t.title} title={t.title} color={t.color} href={t.href} onClick={t.onClick} art={t.art} icon={t.icon} />
          ))}
          {topics.map((t, i) => (
            <BrowseTile key={t.slug} href={`/explore/topic/${t.slug}`} title={t.name} color={VIVID[i % VIVID.length]} art={firstFor(t.slug) ?? t.cover} />
          ))}
        </div>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-subtle">
          <Icon name="sparkles" className="h-3.5 w-3.5" /> {topics.length} topics · {published.length} episodes in this preview
        </p>
      </section>
    </Page>
  );
}
