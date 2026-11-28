"use client";

import { useState } from "react";
import { Header, Page } from "@/components/chrome";
import { EpisodePlay, EpisodeRow, MoreButton } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Empty, PillTabs } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { date } from "@/lib/format";
import { useLibrary, useUI } from "@/lib/store";

type Tab = "all" | "recent" | "played";

export default function SavedEpisodes() {
  const { saved, toggleSave, enqueue, playlists, togglePlaylistEpisode } = useLibrary();
  const toast = useUI((s) => s.toast);
  const [tab, setTab] = useState<Tab>("all");
  const [menu, setMenu] = useState<string | null>(null);
  const list = [...saved].sort((a, b) => (tab === "played" ? b.plays - a.plays : tab === "recent" ? b.at.localeCompare(a.at) : 0));
  const target = menu ? getEpisode(menu) : null;

  return (
    <Page>
      <Header title="Saved Episodes" />
      <div className="px-5 pt-3">
        <PillTabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "all", label: "All" },
            { value: "recent", label: "Recently Saved" },
            { value: "played", label: "Most Played" },
          ]}
        />
        {list.length === 0 && <Empty title="No saved episodes">Tap the bookmark on any episode to save it here.</Empty>}
        <div className="mt-2 divide-y divide-border">
          {list.map((s) => {
            const e = getEpisode(s.id);
            if (!e) return null;
            return (
              <EpisodeRow
                key={s.id}
                episode={e}
                meta={<>{e.durationMin} min · Saved {date(s.at, { year: false })}</>}
                right={
                  <div className="flex items-center">
                    <EpisodePlay episode={e} size={34} tone="soft" />
                    <MoreButton onClick={() => setMenu(e.id)} />
                  </div>
                }
              />
            );
          })}
        </div>
      </div>
      <Sheet open={!!target} onClose={() => setMenu(null)} title={target?.title}>
        {target && (
          <div className="space-y-2">
            <Button
              variant="soft"
              block
              onClick={() => {
                enqueue(target.id);
                toast("Added to queue");
                setMenu(null);
              }}
            >
              Add to Queue
            </Button>
            <p className="pt-2 text-sm font-semibold text-muted">Add to playlist</p>
            {playlists.map((p) => (
              <Button
                key={p.id}
                variant="outline"
                block
                className="border-border text-text"
                onClick={() => {
                  togglePlaylistEpisode(p.id, target.id);
                  toast(p.episodeIds.includes(target.id) ? `Removed from ${p.title}` : `Added to ${p.title}`);
                }}
              >
                {p.episodeIds.includes(target.id) ? "✓ " : ""}
                {p.title}
              </Button>
            ))}
            <Button
              variant="ghost"
              block
              className="text-danger"
              onClick={() => {
                toggleSave(target.id);
                toast("Removed from Saved Episodes");
                setMenu(null);
              }}
            >
              Remove from Saved
            </Button>
          </div>
        )}
      </Sheet>
    </Page>
  );
}
