"use client";

import { useState } from "react";
import Link from "next/link";
import { Play, Share2, Trash2 } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { usePlay } from "@/components/player";
import { Cover, Empty, IconButton, PillTabs, Tag } from "@/components/ui";
import { getTopic } from "@/data/topics";
import { date, ts } from "@/lib/format";
import { findTakeaway } from "@/lib/lookup";
import { useLibrary, useUI } from "@/lib/store";

type Tab = "all" | "topic" | "recent";

export default function MyTakeaways() {
  const ids = useLibrary((s) => s.savedTakeaways);
  const toggleTakeaway = useLibrary((s) => s.toggleTakeaway);
  const openShare = useUI((s) => s.openShare);
  const play = usePlay();
  const [tab, setTab] = useState<Tab>("all");
  const items = ids.map(findTakeaway).filter((x): x is NonNullable<typeof x> => !!x);
  const list = tab === "recent" ? [...items].reverse() : tab === "topic" ? [...items].sort((a, b) => a.episode.topic.localeCompare(b.episode.topic)) : items;

  return (
    <Page>
      <Header title="My Takeaways" />
      <div className="px-5 pt-3">
        <PillTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "all", label: "All" },
            { value: "topic", label: "By Topic" },
            { value: "recent", label: "Recent" },
          ]}
        />
        {list.length === 0 && <Empty icon="lightbulb" title="No takeaways yet">Tap the bookmark next to any Key Takeaway to keep it here.</Empty>}
        <ul className="mt-4 space-y-3">
          {list.map(({ takeaway, episode }) => (
            <li key={takeaway.id} className="rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="flex gap-3">
                <div className="flex-1">
                  <Tag>
                    {getTopic(episode.topic)?.name} · {date(episode.publishedAt, { year: false })}
                  </Tag>
                  <p className="mt-2 text-lg font-semibold leading-snug">&ldquo;{takeaway.text}&rdquo;</p>
                </div>
                <Cover art={episode.cover} className="h-16 w-16" rounded="rounded-xl" />
              </div>
              <div className="mt-3 flex items-center gap-1">
                <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-muted">
                  <button type="button" aria-label={`Play from ${ts(takeaway.ts)}`} onClick={() => play(episode.id, takeaway.ts)} className="inline-flex items-center gap-1 font-semibold text-brand">
                    <Play className="h-3.5 w-3.5 fill-current" /> {ts(takeaway.ts)}
                  </button>
                  <span className="truncate">
                    From:{" "}
                    <Link href={`/episode/${episode.id}`} className="font-semibold text-text">
                      {episode.title}
                    </Link>
                  </span>
                </div>
                <IconButton label="Share takeaway" className="h-8 w-8" onClick={() => openShare({ title: episode.title, subtitle: `${episode.title} · ${ts(takeaway.ts)}`, url: `/episode/${episode.id}/summary`, quote: takeaway.text })}>
                  <Share2 className="text-muted" />
                </IconButton>
                <IconButton label="Remove takeaway" className="h-8 w-8" onClick={() => toggleTakeaway(takeaway.id)}>
                  <Trash2 className="text-muted" />
                </IconButton>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
