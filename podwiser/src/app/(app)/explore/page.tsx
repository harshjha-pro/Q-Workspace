"use client";

import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { BrandBar, Page, SearchLink } from "@/components/chrome";
import { Cover, IconLink, IconTile, Section } from "@/components/ui";
import { learningPaths } from "@/data/episodes";
import { getTopic, popularTopicSlugs, topics, trendingTopicTiles } from "@/data/topics";
import { minutes } from "@/lib/format";

export default function Explore() {
  return (
    <Page>
      <BrandBar
        actions={
          <>
            <IconLink href="/search" label="Search">
              <Search />
            </IconLink>
            <IconLink href="/notifications" label="Notifications">
              <Bell />
            </IconLink>
          </>
        }
      />
      <div className="px-5">
        <h1 className="mt-2 text-[2rem] font-extrabold tracking-tight">Explore Topics</h1>
        <p className="mt-1 text-muted">Dive into topics that matter to you</p>
        <SearchLink className="mt-4" placeholder="Search topics..." />

        <Section title="Popular Categories" href="#all-topics">
          <div className="grid grid-cols-3 gap-3">
            {popularTopicSlugs.map((slug) => {
              const t = getTopic(slug)!;
              return (
                <Link key={slug} href={`/explore/topic/${slug}`} className="flex flex-col items-center gap-2 rounded-2xl bg-surface p-3 text-center shadow-[var(--shadow-card)]">
                  <IconTile icon={t.icon} tint={t.tint} />
                  <span className="text-sm font-semibold leading-tight">{t.name}</span>
                </Link>
              );
            })}
          </div>
        </Section>

        <Section title="Trending Topics">
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5">
            {trendingTopicTiles.map((t) => (
              <Link key={t.title} href={`/explore/topic/${t.slug}`} className="w-40 shrink-0 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
                <Cover art={{ palette: t.palette, icon: t.icon }} className="h-24 w-full" rounded="rounded-none" iconClass="h-10 w-10" />
                <div className="p-3">
                  <p className="font-bold leading-tight">{t.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{t.episodes} episodes</p>
                </div>
              </Link>
            ))}
          </div>
        </Section>

        <Section title="Beginner Starter Paths" href="/explore/paths">
          <div className="space-y-3">
            {learningPaths.slice(0, 2).map((p) => (
              <Link key={p.id} href={`/explore/paths/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <Cover art={p.cover} className="h-16 w-16" rounded="rounded-xl" iconClass="h-8 w-8" />
                <div className="min-w-0">
                  <p className="font-bold">{p.title}</p>
                  <p className="text-sm text-muted">
                    {p.level} · {p.episodeIds.length} episodes · {minutes(p.durationMin)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Section>

        <Section title="All Topics" className="scroll-mt-20">
          <div id="all-topics" className="grid grid-cols-2 gap-2.5">
            {topics.map((t) => (
              <Link key={t.slug} href={`/explore/topic/${t.slug}`} className="flex items-center gap-3 rounded-2xl bg-surface p-2.5 shadow-[var(--shadow-card)]">
                <IconTile icon={t.icon} tint={t.tint} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{t.name}</span>
                  <span className="block text-xs text-muted">{t.episodeCount.toLocaleString()} episodes</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>
      </div>
    </Page>
  );
}
