"use client";

import { useState } from "react";
import { Page } from "@/components/chrome";
import { channelOf, personName } from "@/components/episode";
import { BellLink, BigCard, FilterChips, MeAvatar, MixCard, PersonCircle, RecentTile, Shelf } from "@/components/shelf";
import { MoodCard } from "@/components/sound";
import { getEpisode, learningPaths, published } from "@/data/episodes";
import { channels, people } from "@/data/people";
import { getTopic, topics } from "@/data/topics";
import { MOODS } from "@/lib/moods";
import { useLibrary, useSession } from "@/lib/store";
import type { Episode } from "@/lib/types";

type Filter = "all" | "episodes" | "learning" | "people" | "moods";

const names = (e: Episode) => {
  const n = [...e.guestIds, ...e.hostIds].map(personName);
  return n.length ? `${n.join(", ")} · ${channelOf(e)?.name}` : channelOf(e)?.name;
};

export default function Home() {
  const [filter, setFilter] = useState<Filter>("all");
  const status = useSession((s) => s.status);
  const interests = useSession((s) => s.interests);
  const history = useLibrary((s) => s.history);
  const show = (f: Filter) => filter === "all" || filter === f;

  const fresh = [...published].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 8);
  const recentIds = Array.from(new Set([...history].reverse().map((h) => h.id)));
  const recent = recentIds.map((id) => getEpisode(id)!).filter(Boolean);
  const recentTopics = new Set(recent.map((e) => e.topic));
  const basedOn = published.filter((e) => recentTopics.has(e.topic) && !recentIds.includes(e.id)).slice(0, 8);
  const picks = published.filter((e) => e.featured);
  const trending = [...published].sort((a, b) => b.views - a.views).slice(0, 8);

  // Topic mixes: the listener's interests first, then the most popular topics.
  const mixTopics = Array.from(new Set([...interests, "entrepreneurship", "ai", "productivity", "health", "psychology"])).slice(0, 6);
  const mixes = mixTopics
    .map((slug, i) => {
      const t = getTopic(slug);
      if (!t) return null;
      const eps = published.filter((e) => e.topic === slug);
      const ppl = Array.from(new Set(eps.flatMap((e) => [...e.guestIds, ...e.hostIds])))
        .map((id) => people.find((p) => p.id === id)!)
        .filter(Boolean);
      const portraits = (ppl.length >= 3 ? ppl : [...ppl, ...people.filter((p) => !ppl.includes(p))]).slice(0, 3);
      const caption = eps.length ? Array.from(new Set(eps.map((e) => channelOf(e)?.name))).slice(0, 4).join(", ") : t.description;
      return { t, portraits, caption, color: ["#FF7A6B", "#7EE6D2", "#D2F26B", "#FFB86B", "#B9A6FF", "#8FD3FF"][i % 6] };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);

  return (
    <Page>
      <header className="pt-safe sticky top-0 z-30 bg-white/95 backdrop-blur">
        <div className="flex h-16 items-center gap-2 px-4">
          <MeAvatar />
          <FilterChips<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "episodes", label: "Episodes" },
              { value: "learning", label: "Learning" },
              { value: "people", label: "People" },
              { value: "moods", label: "Moods" },
            ]}
          />
          <BellLink />
        </div>
      </header>

      {filter === "all" && status === "user" && recent.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-2 px-5">
          {recent.slice(0, 6).map((e) => (
            <RecentTile key={e.id} href={`/episode/${e.id}`} art={e.cover} title={e.title} />
          ))}
        </div>
      )}

      {show("episodes") && (
        <Shelf title="Fresh This Week" href="/search?sort=newest" className={filter === "all" && status === "user" ? "mt-7" : "mt-3"}>
          {fresh.map((e) => (
            <BigCard key={e.id} href={`/episode/${e.id}`} art={e.cover} title={e.title} caption={names(e)} />
          ))}
        </Shelf>
      )}

      {show("moods") && (
        <Shelf title="Read With a Mood">
          {MOODS.map((m) => (
            <MoodCard key={m.id} mood={m} />
          ))}
        </Shelf>
      )}

      {show("learning") && (
        <Shelf title="Recommended Topic Mixes" href="/explore">
          {mixes.map(({ t, portraits, caption, color }) => (
            <MixCard key={t.slug} href={`/explore/topic/${t.slug}`} color={color} label="TOPIC MIX" name={t.name} people={portraits} caption={caption} />
          ))}
        </Shelf>
      )}

      {show("episodes") && basedOn.length > 0 && (
        <Shelf title="Based on Your Recent Reading">
          {basedOn.map((e) => (
            <BigCard key={e.id} href={`/episode/${e.id}`} art={e.cover} title={e.title} caption={`“${e.leadTakeaway}”`} />
          ))}
        </Shelf>
      )}

      {show("episodes") && (
        <Shelf title="Editor's Picks" href="/search?sort=featured">
          {picks.map((e) => (
            <BigCard key={e.id} href={`/episode/${e.id}`} art={e.cover} title={e.title} caption={`“${e.leadTakeaway}”`} />
          ))}
        </Shelf>
      )}

      {show("learning") && (
        <Shelf title="Learning Paths" href="/explore/paths">
          {learningPaths.map((p) => (
            <BigCard key={p.id} href={`/explore/paths/${p.id}`} art={p.cover} title={p.title} caption={`${p.level} · ${p.episodeIds.length} episodes · ${p.summary}`} />
          ))}
        </Shelf>
      )}

      {show("people") && (
        <Shelf title="Popular Guests & Hosts" href="/explore/people">
          {people.slice(0, 9).map((p) => (
            <PersonCircle key={p.id} href={`/people/${p.id}`} name={p.name} sub={p.role} tint={p.tint} />
          ))}
        </Shelf>
      )}

      {show("episodes") && (
        <Shelf title="Trending Now" href="/search?sort=popular">
          {trending.map((e) => (
            <BigCard key={e.id} href={`/episode/${e.id}`} art={e.cover} title={e.title} caption={names(e)} />
          ))}
        </Shelf>
      )}

      {show("people") && (
        <Shelf title="Shows to Follow" href="/explore/people">
          {channels.map((c) => (
            <BigCard key={c.id} href={`/channel/${c.id}`} art={c.cover} caption={c.name} round />
          ))}
        </Shelf>
      )}

      {show("learning") && (
        <Shelf title="Browse by Topic" href="/explore">
          {topics.slice(0, 10).map((t) => (
            <BigCard key={t.slug} href={`/explore/topic/${t.slug}`} art={t.cover} title={t.name} caption={`${t.episodeCount.toLocaleString()} episodes`} />
          ))}
        </Shelf>
      )}
      <div className="h-6" aria-hidden />
    </Page>
  );
}
