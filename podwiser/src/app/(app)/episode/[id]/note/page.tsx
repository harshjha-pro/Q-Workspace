"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ChevronRight, Clock, Info, Plus } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, NotFound } from "@/components/episode";
import { Button, Cover, LinkButton, Empty, Select } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { ts } from "@/lib/format";
import { useLibrary, usePlayer, useSession, useUI } from "@/lib/store";

const MAX = 1000;

/** Add Your Own Podcast Notes. The timestamp defaults to where the player is now. */
export default function AddNote() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const status = useSession((s) => s.status);
  const position = usePlayer((s) => (s.episodeId === id ? Math.floor(s.position) : 0));
  const allNotes = useLibrary((s) => s.notes);
  const notes = allNotes.filter((n) => n.episodeId === id);
  const addNote = useLibrary((s) => s.addNote);
  const toast = useUI((s) => s.toast);
  const [body, setBody] = useState("");
  const [stamp, setStamp] = useState<"now" | "none" | number>("now");
  if (!ep) return <NotFound />;
  const tsValue = stamp === "now" ? position : stamp === "none" ? undefined : stamp;

  if (status !== "user")
    return (
      <Page>
        <EpisodeHeader episode={ep} title="My Notes" save={false} />
        <Empty icon="clipboard" title="Write notes while you listen" action={<LinkButton href="/signup">Create a free account</LinkButton>}>
          Notes are saved to My Space and work offline.
        </Empty>
      </Page>
    );

  return (
    <Page>
      <EpisodeHeader episode={ep} title="My Notes" save={false} />
      <div className="px-5 pt-4">
        <Link href={`/episode/${id}`} className="flex items-center gap-3 rounded-2xl bg-brand-softer p-3">
          <Cover art={ep.cover} className="h-14 w-14" rounded="rounded-xl" />
          <span className="flex-1">
            <span className="block font-bold">{ep.title}</span>
            <span className="text-sm text-muted">
              {ep.number ? `Ep. ${ep.number} · ` : ""}
              {ep.durationMin} min
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-subtle" />
        </Link>

        <form
          className="mt-4 rounded-2xl bg-surface p-4 shadow-[var(--shadow-card)]"
          onSubmit={(e) => {
            e.preventDefault();
            if (!body.trim()) return;
            const firstLine = body.trim().split("\n")[0];
            addNote({ episodeId: id, title: firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine, body: body.trim(), ts: tsValue });
            setBody("");
            toast("Note saved");
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Add Note</h2>
            <Info className="h-5 w-5 text-brand" aria-label="Notes are private to you" />
          </div>
          <label className="mt-3 block">
            <span className="sr-only">Note</span>
            <textarea
              value={body}
              maxLength={MAX}
              onChange={(e) => setBody(e.target.value)}
              placeholder="My idea: interview early users before building the product."
              className="min-h-32 w-full resize-none rounded-xl border border-border bg-surface p-3 outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
            />
          </label>
          <p className="text-right text-xs text-subtle">
            {body.length}/{MAX}
          </p>
          <label className="mt-2 flex items-center gap-3 rounded-xl border border-border px-3 py-2">
            <Clock className="h-5 w-5 text-muted" />
            <span className="flex-1 font-medium">Add Timestamp</span>
            <Select
              aria-label="Timestamp"
              value={String(stamp)}
              onChange={(e) => setStamp(e.target.value === "now" || e.target.value === "none" ? (e.target.value as "now" | "none") : Number(e.target.value))}
              className="w-36 border-0 py-1 text-right font-semibold focus:ring-0"
            >
              <option value="now">{ts(position)} (now)</option>
              {ep.chapters.map((c) => (
                <option key={c.start} value={c.start}>
                  {ts(c.start)} {c.title}
                </option>
              ))}
              <option value="none">No timestamp</option>
            </Select>
          </label>
          <Button type="submit" block size="lg" className="mt-4" disabled={!body.trim()}>
            Save Note
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between">
          <h2 className="text-lg font-bold">My Notes History</h2>
          <Link href="/my-space/notes" className="inline-flex items-center gap-1 text-sm font-semibold text-brand">
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <ul className="mt-2 space-y-2">
          {notes.length === 0 && <li className="text-muted">No notes yet for this episode.</li>}
          {notes.map((n) => (
            <li key={n.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--tint-amber-bg)] text-[var(--tint-amber-fg)]">✎</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{n.title}</span>
                <span className="text-xs text-muted">
                  {n.ts !== undefined ? `${ts(n.ts)} · ` : ""}
                  {new Date(n.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <Button variant="outline" block className="mt-4" onClick={() => document.querySelector("textarea")?.focus()}>
          <Plus /> Add New Note
        </Button>
      </div>
    </Page>
  );
}
