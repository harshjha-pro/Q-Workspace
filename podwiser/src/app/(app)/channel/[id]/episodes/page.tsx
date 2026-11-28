"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Search } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, NotFound, SaveButton } from "@/components/episode";
import { published } from "@/data/episodes";
import { channels } from "@/data/people";
import { date } from "@/lib/format";

export default function ChannelEpisodes() {
  const { id } = useParams<{ id: string }>();
  const c = channels.find((x) => x.id === id);
  const [q, setQ] = useState("");
  if (!c) return <NotFound what="channel" />;
  const eps = published
    .filter((e) => e.channelId === id && (!q || e.title.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return (
    <Page>
      <Header title="Episodes" />
      <div className="px-5 pt-3">
        <label className="relative block">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${c.name}`} aria-label="Search episodes" className="h-11 w-full rounded-full border border-border bg-surface pl-11 pr-4 outline-none focus:border-brand" />
        </label>
        <div className="mt-2 divide-y divide-border">
          {eps.map((e) => (
            <EpisodeRow key={e.id} episode={e} meta={<>{e.durationMin} min · {date(e.publishedAt)}</>} right={<SaveButton episodeId={e.id} />} />
          ))}
        </div>
      </div>
    </Page>
  );
}
