"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { Cover, Empty, PillTabs } from "@/components/ui";
import { date } from "@/lib/format";
import { findResource } from "@/lib/lookup";
import { RESOURCE_TABS } from "@/lib/resources";
import { useLibrary } from "@/lib/store";
import type { ResourceType } from "@/lib/types";

/** Uses the same five resource types as the episode page (design fix). */
export default function SavedResources() {
  const saved = useLibrary((s) => s.savedResources);
  const [tab, setTab] = useState<"all" | ResourceType>("all");
  const items = saved.map((s) => ({ ...findResource(s.id)!, at: s.at })).filter((x) => x.resource && (tab === "all" || x.resource.type === tab));
  const label = (t: ResourceType) => RESOURCE_TABS.find((x) => x.value === t)!.label.replace(/s$/, "");
  return (
    <Page>
      <Header title="Saved Resources" />
      <div className="px-5 pt-3">
        <PillTabs value={tab} onChange={setTab} tabs={[{ value: "all", label: "All" }, ...RESOURCE_TABS]} />
        {items.length === 0 && <Empty icon="book" title="Nothing saved here">Save books, tools and articles from any episode.</Empty>}
        <ul className="mt-3 divide-y divide-border">
          {items.map(({ resource: r, episode, at }) => (
            <li key={r.id}>
              <Link href={`/episode/${episode.id}/resources`} className="flex items-center gap-3 py-3">
                <Cover art={{ palette: r.palette, icon: r.icon }} className="h-14 w-14" rounded="rounded-xl" iconClass="h-7 w-7" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{r.title}</span>
                  <span className="block text-sm text-muted">
                    {label(r.type)} · {r.by}
                  </span>
                  <span className="text-xs text-subtle">Saved {date(at, { year: false })}</span>
                </span>
                <ExternalLink className="h-5 w-5 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
