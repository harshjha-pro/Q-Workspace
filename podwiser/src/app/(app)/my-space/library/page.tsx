"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, SaveButton } from "@/components/episode";
import { Cover, Empty, PillTabs } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { findResource, findTakeaway } from "@/lib/lookup";
import { useLibrary } from "@/lib/store";

type Tab = "all" | "episodes" | "takeaways" | "resources";

/** One library over everything saved. "Insights" from the mockup is renamed Takeaways (design fix). */
export default function MyLibrary() {
  const { saved, savedTakeaways, savedResources } = useLibrary();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const match = (s: string) => !q || s.toLowerCase().includes(q.toLowerCase());

  const eps = saved.map((s) => getEpisode(s.id)!).filter((e) => e && match(e.title));
  const tks = savedTakeaways.map(findTakeaway).filter((x): x is NonNullable<typeof x> => !!x && match(x.takeaway.text));
  const res = savedResources.map((r) => findResource(r.id)).filter((x): x is NonNullable<typeof x> => !!x && match(x.resource.title));
  const empty = (tab === "all" || tab === "episodes" ? eps.length : 0) + (tab === "all" || tab === "takeaways" ? tks.length : 0) + (tab === "all" || tab === "resources" ? res.length : 0) === 0;

  return (
    <Page>
      <Header title="My Library" />
      <div className="px-5 pt-3">
        <PillTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "all", label: "All" },
            { value: "episodes", label: "Episodes" },
            { value: "takeaways", label: "Takeaways" },
            { value: "resources", label: "Resources" },
          ]}
        />
        <label className="relative mt-3 block">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your library..." aria-label="Search your library" className="h-11 w-full rounded-full border border-border bg-surface pl-11 pr-4 outline-none focus:border-brand" />
        </label>
        {empty && <Empty title="Nothing here yet">Save episodes, takeaways and resources and they appear here.</Empty>}
        {(tab === "all" || tab === "episodes") && eps.length > 0 && (
          <div className="mt-3 divide-y divide-border">
            {eps.map((e) => (
              <EpisodeRow key={e.id} episode={e} right={<SaveButton episodeId={e.id} />} />
            ))}
          </div>
        )}
        {(tab === "all" || tab === "takeaways") && tks.length > 0 && (
          <div className="mt-4 space-y-2">
            {tab === "all" && <h2 className="font-bold">Takeaways</h2>}
            {tks.map(({ takeaway, episode }) => (
              <Link key={takeaway.id} href={`/episode/${episode.id}/summary`} className="block rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <p className="font-semibold">&ldquo;{takeaway.text}&rdquo;</p>
                <p className="mt-1 text-xs text-muted">From: {episode.title}</p>
              </Link>
            ))}
          </div>
        )}
        {(tab === "all" || tab === "resources") && res.length > 0 && (
          <div className="mt-4 space-y-2">
            {tab === "all" && <h2 className="font-bold">Resources</h2>}
            {res.map(({ resource, episode }) => (
              <Link key={resource.id} href={`/episode/${episode.id}/resources`} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <Cover art={{ palette: resource.palette, icon: resource.icon }} className="h-12 w-12" rounded="rounded-lg" iconClass="h-6 w-6" />
                <span>
                  <span className="block font-semibold">{resource.title}</span>
                  <span className="text-xs text-muted">{resource.by}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
