"use client";

import { useParams } from "next/navigation";
import { Globe, Lock, Play, Shuffle, Trash2 } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { EpisodeRow, NotFound, ShareButton } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Button, Cover, Empty, IconButton, LinkButton, Toggle } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { minutes } from "@/lib/format";
import { useLibrary, useUI } from "@/lib/store";
import type { CoverArt } from "@/lib/types";

export default function PlaylistDetail() {
  const { id } = useParams<{ id: string }>();
  const p = useLibrary((s) => s.playlists.find((x) => x.id === id));
  const togglePlaylistEpisode = useLibrary((s) => s.togglePlaylistEpisode);
  const setPlaylistPublic = useLibrary((s) => s.setPlaylistPublic);
  const enqueue = useLibrary((s) => s.enqueue);
  const toast = useUI((s) => s.toast);
  const play = usePlay();
  if (!p) return <NotFound what="playlist" />;
  const eps = p.episodeIds.map((x) => getEpisode(x)!).filter(Boolean);
  const total = eps.reduce((n, e) => n + e.durationMin, 0);

  return (
    <Page>
      <Header title={p.title} actions={p.isPublic ? <ShareButton title={p.title} subtitle="Collection on Podwiser" url={`/community/collection/${p.id}`} /> : undefined} />
      <div className="px-5 pt-4">
        <div className="flex gap-4">
          <Cover art={{ palette: p.palette as CoverArt["palette"], icon: p.icon }} className="h-28 w-28" iconClass="h-12 w-12" />
          <div>
            <h1 className="text-2xl font-extrabold leading-tight">{p.title}</h1>
            <p className="mt-1 text-sm text-muted">
              {eps.length} episodes · {minutes(total)}
            </p>
            <label className="mt-3 flex items-center gap-2 text-sm font-semibold">
              <Toggle checked={p.isPublic} onChange={(v) => (setPlaylistPublic(p.id, v), toast(v ? "Published as a public Collection" : "Now private"))} label="Public collection" />
              {p.isPublic ? (
                <span className="inline-flex items-center gap-1 text-brand">
                  <Globe className="h-4 w-4" /> Public Collection
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-muted">
                  <Lock className="h-4 w-4" /> Private
                </span>
              )}
            </label>
          </div>
        </div>
        {eps.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button onClick={() => (play(eps[0].id), eps.slice(1).forEach((e) => enqueue(e.id)), toast("Playing; the rest is in your queue"))}>
              <Play className="fill-current" /> Play all
            </Button>
            <Button variant="soft" onClick={() => {
              const order = [...eps].sort(() => Math.random() - 0.5);
              play(order[0].id);
              order.slice(1).forEach((e) => enqueue(e.id));
              toast("Shuffling");
            }}>
              <Shuffle /> Shuffle
            </Button>
          </div>
        )}
        {eps.length === 0 ? (
          <Empty title="This playlist is empty" action={<LinkButton href="/my-space/saved">Add from Saved Episodes</LinkButton>} />
        ) : (
          <div className="mt-3 divide-y divide-border">
            {eps.map((e) => (
              <EpisodeRow
                key={e.id}
                episode={e}
                right={
                  <IconButton label={`Remove ${e.title}`} onClick={() => togglePlaylistEpisode(p.id, e.id)}>
                    <Trash2 className="text-muted" />
                  </IconButton>
                }
              />
            ))}
          </div>
        )}
      </div>
    </Page>
  );
}
