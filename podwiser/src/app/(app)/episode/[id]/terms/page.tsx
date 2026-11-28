"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Empty, Tip } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { ts } from "@/lib/format";

export default function KeyTerminologies() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [q, setQ] = useState("");
  const play = usePlay();
  if (!ep) return <NotFound />;
  const terms = ep.terms.filter((t) => !q || `${t.term} ${t.definition}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page>
      <EpisodeHeader episode={ep} title="Key Terminologies" />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-4">
        <label className="relative block">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms..." aria-label="Search terms" className="h-12 w-full rounded-full border border-border bg-surface pl-11 pr-4 outline-none focus:border-brand" />
        </label>
        {terms.length === 0 ? (
          <Empty title="No matching terms" />
        ) : (
          <ul className="mt-3 space-y-2">
            {terms.map((t) => (
              <li key={t.term}>
                <button type="button" onClick={() => play(ep.id, t.ts)} className="flex w-full items-start gap-3 rounded-2xl bg-surface p-4 text-left shadow-[var(--shadow-card)]" aria-label={`${t.term}: play from ${ts(t.ts)}`}>
                  <span className="flex-1">
                    <span className="block text-lg font-bold">{t.term}</span>
                    <span className="mt-0.5 block text-muted">{t.definition}</span>
                  </span>
                  <span className="rounded-lg bg-brand-soft px-2 py-1 text-sm font-semibold text-brand">{ts(t.ts)}</span>
                  <ChevronRight className="mt-1 h-5 w-5 text-subtle" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <Tip>Use these terms to better understand the episode and apply the concepts. Tap a term to hear where it was discussed.</Tip>
        </div>
      </div>
    </Page>
  );
}
