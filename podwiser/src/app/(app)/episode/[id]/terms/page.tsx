"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Search } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { Empty, Stamp, Tip } from "@/components/ui";
import { getEpisode } from "@/data/episodes";

export default function KeyTerminologies() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [q, setQ] = useState("");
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
                <div className="flex w-full items-start gap-3 rounded-2xl bg-surface p-4 text-left shadow-[var(--shadow-card)]">
                  <span className="flex-1">
                    <span className="block text-lg font-bold">{t.term}</span>
                    <span className="mt-0.5 block text-muted">{t.definition}</span>
                  </span>
                  <Stamp seconds={t.ts} className="mt-1" />
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <Tip>Use these terms to better understand the episode and apply the concepts. Times show where each term comes up in the original episode.</Tip>
        </div>
      </div>
    </Page>
  );
}
