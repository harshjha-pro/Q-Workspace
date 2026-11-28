"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Bookmark, BookmarkCheck, Download } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { Button, Cover, Empty, PillTabs } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { useGuard, useLibrary, useUI } from "@/lib/store";
import type { ResourceType } from "@/lib/types";
import { RESOURCE_TABS, resourceAction } from "@/lib/resources";

export default function ResourcesMentioned() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [tab, setTab] = useState<ResourceType>("book");
  const saved = useLibrary((s) => s.savedResources);
  const toggleResource = useLibrary((s) => s.toggleResource);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  if (!ep) return <NotFound />;
  const list = ep.resources.filter((r) => r.type === tab);

  return (
    <Page>
      <EpisodeHeader episode={ep} title="Resources Mentioned" save={false} />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-4">
        <PillTabs value={tab} onChange={setTab} tabs={RESOURCE_TABS} />
        {list.length === 0 ? (
          <Empty icon="book" title={`No ${RESOURCE_TABS.find((t) => t.value === tab)!.label.toLowerCase()} in this episode`} />
        ) : (
          <ul className="mt-4 space-y-3">
            {list.map((r) => {
              const isSaved = saved.some((x) => x.id === r.id);
              const act = resourceAction[r.type];
              return (
                <li key={r.id} className="flex gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                  <Cover art={{ palette: r.palette, icon: r.icon }} className="h-24 w-[4.5rem]" rounded="rounded-lg" iconClass="h-8 w-8" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold leading-snug">{r.title}</p>
                        <p className="text-sm text-muted">{r.by}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={isSaved ? "Remove from Saved Resources" : "Save resource"}
                        aria-pressed={isSaved}
                        onClick={() =>
                          guard("save resources", () => {
                            toggleResource(r.id);
                            toast(isSaved ? "Removed from Saved Resources" : "Saved to My Space");
                          })
                        }
                        className="p-1 text-brand"
                      >
                        {isSaved ? <BookmarkCheck className="h-5 w-5 fill-current" /> : <Bookmark className="h-5 w-5" />}
                      </button>
                    </div>
                    <p className="mt-1 text-sm">{r.description}</p>
                    <Button size="sm" variant={act.primary ? "primary" : "soft"} block className="mt-2" onClick={() => toast("Outbound links are added by editors (M3)")}>
                      <act.icon /> {act.label}
                    </Button>
                    {r.type === "book" && <p className="mt-1 text-[11px] text-subtle">If Podwiser earns a commission from this link, it will say so here.</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Button
          block
          size="lg"
          className="mt-5"
          onClick={() =>
            guard("save resources", () => {
              ep.resources.forEach((r) => {
                if (!useLibrary.getState().savedResources.some((x) => x.id === r.id)) toggleResource(r.id);
              });
              toast(`Saved ${ep.resources.length} resources`);
            })
          }
        >
          <Download /> Save All Resources
        </Button>
      </div>
    </Page>
  );
}
