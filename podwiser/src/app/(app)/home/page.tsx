"use client";

import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { BrandBar, Page, SearchLink } from "@/components/chrome";
import { EpisodeRow, EpisodeTile, HeroCard } from "@/components/episode";
import { IconLink, IconTile, Section, Cover } from "@/components/ui";
import { episodes, getEpisode, learningPaths, published } from "@/data/episodes";
import { channels, people } from "@/data/people";
import { getTopic, homeTrendingSlugs } from "@/data/topics";
import { useLibrary, useSession } from "@/lib/store";
import { Avatar } from "@/components/ui";
import { minutes } from "@/lib/format";

export default function Home() {
  const interests = useSession((s) => s.interests);
  const status = useSession((s) => s.status);
  const history = useLibrary((s) => s.history);
  const hero = episodes.find((e) => e.trending) ?? episodes[0];
  const picks = published.filter((e) => e.featured);
  const recent = [...published].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 8);
  const forYou = published.filter((e) => interests.includes(e.topic) && !e.featured).slice(0, 6);
  const mostSaved = [...published].sort((a, b) => b.saves - a.saves).slice(0, 6);
  const continueEp = history.length ? getEpisode(history[history.length - 1].id) : undefined;

  return (
    <Page>
      <BrandBar
        actions={
          <>
            <IconLink href="/search" label="Search">
              <Search />
            </IconLink>
            <IconLink href="/notifications" label="Notifications" dot>
              <Bell />
            </IconLink>
          </>
        }
      />
      <div className="px-5">
        <h1 className="mt-2 text-[2rem] font-extrabold leading-tight tracking-tight">Discover Ideas</h1>
        <p className="mt-1 text-lg text-muted">Explore trending podcasts and find topics you&apos;ll love.</p>
        <SearchLink className="mt-5" />

        <div className="mt-5">
          <HeroCard episode={hero} />
        </div>

        <Section title="Trending Topics" href="/explore">
          <div className="grid grid-cols-4 gap-3">
            {homeTrendingSlugs.map((slug) => {
              const t = getTopic(slug)!;
              return (
                <Link key={slug} href={`/explore/topic/${slug}`} className="flex flex-col items-center gap-2 text-center text-sm font-medium">
                  <IconTile icon={t.icon} tint={t.tint} size="lg" className="w-full" />
                  {t.name.split(" ")[0]}
                </Link>
              );
            })}
          </div>
        </Section>

        {status === "user" && continueEp && (
          <Section title="Continue Listening">
            <EpisodeRow episode={continueEp} meta={<>Resume · {continueEp.durationMin} min</>} />
          </Section>
        )}

        <Section title="Editor's Picks" href="/search?sort=featured">
          <div className="divide-y divide-border">
            {picks.map((e) => (
              <EpisodeRow key={e.id} episode={e} quote={e.leadTakeaway} />
            ))}
          </div>
        </Section>

        {forYou.length > 0 && (
          <Section title="Recommended for You" href="/search">
            <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
              {forYou.map((e) => (
                <EpisodeTile key={e.id} episode={e} />
              ))}
            </div>
          </Section>
        )}

        <Section title="Featured Learning Paths" href="/explore/paths">
          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
            {learningPaths.map((p) => (
              <Link key={p.id} href={`/explore/paths/${p.id}`} className="w-64 shrink-0 overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
                <Cover art={p.cover} className="h-28 w-full" rounded="rounded-none" iconClass="h-12 w-12" />
                <div className="p-3">
                  <p className="text-xs font-semibold text-success">{p.level}</p>
                  <p className="font-bold">{p.title}</p>
                  <p className="text-xs text-muted">
                    {p.episodeIds.length} episodes · {minutes(p.durationMin)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Section>

        <Section title="Recently Added" href="/search?sort=newest">
          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
            {recent.map((e) => (
              <EpisodeTile key={e.id} episode={e} />
            ))}
          </div>
        </Section>

        <Section title="Popular Guests & Hosts">
          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
            {people.slice(0, 8).map((p) => (
              <Link key={p.id} href={`/people/${p.id}`} className="flex w-20 shrink-0 flex-col items-center gap-1.5 text-center">
                <Avatar name={p.name} tint={p.tint} size={64} />
                <span className="line-clamp-2 text-xs font-semibold leading-tight">{p.name}</span>
              </Link>
            ))}
          </div>
        </Section>

        <Section title="Popular Channels">
          <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5">
            {channels.slice(0, 7).map((c) => (
              <Link key={c.id} href={`/channel/${c.id}`} className="w-28 shrink-0">
                <Cover art={c.cover} className="aspect-square w-28" iconClass="h-10 w-10" />
                <p className="mt-1.5 line-clamp-2 text-xs font-semibold">{c.name}</p>
              </Link>
            ))}
          </div>
        </Section>

        <Section title="Most Saved" href="/search?sort=saved">
          <div className="divide-y divide-border">
            {mostSaved.map((e) => (
              <EpisodeRow key={e.id} episode={e} />
            ))}
          </div>
        </Section>
      </div>
    </Page>
  );
}
