"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Plus, Search } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { MoreButton } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Cover, Empty, Field, IconButton, Input } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { minutes } from "@/lib/format";
import { useLibrary, useUI } from "@/lib/store";
import type { CoverArt } from "@/lib/types";

/** Playlists are private; making one public turns it into a Collection (default #6). */
export default function MyPlaylists() {
  const router = useRouter();
  const { playlists, addPlaylist, removePlaylist, setPlaylistPublic } = useLibrary();
  const toast = useUI((s) => s.toast);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const list = playlists.filter((p) => !q || p.title.toLowerCase().includes(q.toLowerCase()));
  const target = playlists.find((p) => p.id === menu);

  return (
    <Page>
      <Header
        title="My Playlists"
        actions={
          <IconButton label="Create playlist" onClick={() => setCreating(true)}>
            <Plus />
          </IconButton>
        }
      />
      <div className="px-5 pt-3">
        <label className="relative block">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search playlists..." aria-label="Search playlists" className="h-11 w-full rounded-full border border-border bg-surface pl-11 pr-4 outline-none focus:border-brand" />
        </label>
        {list.length === 0 && <Empty title="No playlists yet" />}
        <ul className="mt-4 grid grid-cols-2 gap-3">
          {list.map((p) => {
            const eps = p.episodeIds.map((x) => getEpisode(x)).filter(Boolean);
            const total = eps.reduce((n, e) => n + (e?.durationMin ?? 0), 0);
            return (
              <li key={p.id} className="relative overflow-hidden rounded-2xl bg-surface shadow-[var(--shadow-card)]">
                <Cover art={{ palette: p.palette as CoverArt["palette"], icon: p.icon }} className="h-28 w-full" rounded="rounded-none" iconClass="h-10 w-10" />
                {p.isPublic && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-[#0e1b33]">
                    <Globe className="h-3 w-3" /> Collection
                  </span>
                )}
                <div className="flex items-start justify-between gap-1 p-3">
                  <div className="min-w-0">
                    <Link href={`/my-space/playlists/${p.id}`} className="line-clamp-2 font-bold leading-snug after:absolute after:inset-0">
                      {p.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {eps.length} episodes · {minutes(total)}
                    </p>
                  </div>
                  <span className="relative z-10 -mr-2">
                    <MoreButton onClick={() => setMenu(p.id)} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <Button variant="outline" block size="lg" className="mt-5" onClick={() => setCreating(true)}>
          <Plus /> Create New Playlist
        </Button>
      </div>

      <Sheet open={creating} onClose={() => setCreating(false)} title="New Playlist">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            const id = addPlaylist(title.trim());
            setTitle("");
            setCreating(false);
            router.push(`/my-space/playlists/${id}`);
          }}
          className="space-y-4"
        >
          <Field label="Name" required>
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Commute listening" />
          </Field>
          <Button type="submit" block size="lg" disabled={!title.trim()}>
            Create
          </Button>
        </form>
      </Sheet>
      <Sheet open={!!target} onClose={() => setMenu(null)} title={target?.title}>
        {target && (
          <div className="space-y-2">
            <Button
              variant="soft"
              block
              onClick={() => {
                setPlaylistPublic(target.id, !target.isPublic);
                toast(target.isPublic ? "Now private" : "Published as a public Collection");
                setMenu(null);
              }}
            >
              {target.isPublic ? "Make private" : "Publish as a Collection"}
            </Button>
            <Button
              variant="ghost"
              block
              className="text-danger"
              onClick={() => {
                removePlaylist(target.id);
                toast("Playlist deleted");
                setMenu(null);
              }}
            >
              Delete playlist
            </Button>
          </div>
        )}
      </Sheet>
    </Page>
  );
}
