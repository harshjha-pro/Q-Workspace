"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { MoreButton } from "@/components/episode";
import { Sheet } from "@/components/sheets";
import { Button, Cover, Empty, IconLink } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { ts } from "@/lib/format";
import { ago } from "@/lib/lookup";
import { useLibrary, useUI, usePlayer } from "@/lib/store";
import { shareOrCopyText } from "@/lib/ics";

export default function MyNotes() {
  const notes = useLibrary((s) => s.notes);
  const removeNote = useLibrary((s) => s.removeNote);
  const toast = useUI((s) => s.toast);
  const current = usePlayer((s) => s.episodeId);
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const list = notes.filter((n) => !q || `${n.title} ${n.body}`.toLowerCase().includes(q.toLowerCase()));
  const target = notes.find((n) => n.id === menu);

  return (
    <Page>
      <Header
        title="My Notes"
        actions={
          <>
            <button type="button" aria-label="Search notes" onClick={() => setSearching(!searching)} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-surface-3">
              <Search className="h-5 w-5" />
            </button>
            <IconLink href={`/episode/${current ?? "startup-playbook"}/note`} label="New note" tone="soft" className="h-8 w-8">
              <Plus />
            </IconLink>
          </>
        }
      />
      <div className="px-5 pt-3">
        {searching && <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" aria-label="Search notes" className="mb-2 h-11 w-full rounded-full border border-border bg-surface px-4 outline-none focus:border-brand" />}
        {list.length === 0 && <Empty icon="clipboard" title="No notes yet">Add notes from any episode while you listen.</Empty>}
        <ul className="divide-y divide-border">
          {list.map((n) => {
            const e = getEpisode(n.episodeId);
            return (
              <li key={n.id} className="relative flex gap-3 py-4">
                {e && <Cover art={e.cover} className="h-16 w-16" rounded="rounded-xl" />}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between">
                    <Link href={`/episode/${n.episodeId}/note`} className="font-bold after:absolute after:inset-0">
                      {n.title}
                    </Link>
                    <span className="relative z-10">
                      <MoreButton onClick={() => setMenu(n.id)} />
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted">{n.body}</p>
                  <p className="mt-1 flex justify-between text-xs text-subtle">
                    <span>
                      From: {e?.title}
                      {n.ts !== undefined && ` · ${ts(n.ts)}`}
                    </span>
                    <span>{ago(n.createdAt)}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <Sheet open={!!target} onClose={() => setMenu(null)} title={target?.title}>
        {target && (
          <div className="space-y-2">
            <Button
              variant="soft"
              block
              onClick={async () => {
                const r = await shareOrCopyText(target.title, target.body);
                if (r === "copied") toast("Note copied");
                setMenu(null);
              }}
            >
              Share or copy note
            </Button>
            <Button
              variant="ghost"
              block
              className="text-danger"
              onClick={() => {
                removeNote(target.id);
                toast("Note deleted");
                setMenu(null);
              }}
            >
              Delete note
            </Button>
          </div>
        )}
      </Sheet>
    </Page>
  );
}
