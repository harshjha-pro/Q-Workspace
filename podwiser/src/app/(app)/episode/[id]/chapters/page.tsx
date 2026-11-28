"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, ChevronDown, Circle, Lightbulb, Search, Share2 } from "lucide-react";
import { Page } from "@/components/chrome";
import { EpisodeHeader, EpisodeTabs, NotFound } from "@/components/episode";
import { usePlay } from "@/components/player";
import { PlayCircle, SoftCard } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { cn, ts } from "@/lib/format";
import { useGuard, useLibrary, usePlayer, useUI } from "@/lib/store";

const NO_CHAPTERS: number[] = [];

export default function ChaptersPage() {
  const { id } = useParams<{ id: string }>();
  const ep = getEpisode(id);
  const [open, setOpen] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const play = usePlay();
  const position = usePlayer((s) => (s.episodeId === id ? s.position : -1));
  const playing = usePlayer((s) => s.episodeId === id && s.playing);
  const completed = useLibrary((s) => s.completedChapters[id]) ?? NO_CHAPTERS;
  const toggleChapter = useLibrary((s) => s.toggleChapter);
  const openShare = useUI((s) => s.openShare);
  const guard = useGuard();
  if (!ep) return <NotFound />;

  const chapters = ep.chapters.map((c, i) => ({ ...c, i, end: ep.chapters[i + 1]?.start ?? ep.durationMin * 60 }));
  const shown = chapters.filter((c) => !q || `${c.title} ${c.description}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <Page>
      <EpisodeHeader episode={ep} title="Chapters" save={false} />
      <EpisodeTabs id={id} />
      <div className="px-5 pt-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold">
            {ep.chapters.length} Chapters · {ep.durationMin} min
          </p>
          <p className="text-sm text-muted">
            {completed.length}/{ep.chapters.length} done
          </p>
        </div>
        <label className="relative mt-3 block">
          <Search className="absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-subtle" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search within chapters" aria-label="Search within chapters" className="h-11 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-sm outline-none focus:border-brand" />
        </label>
        <ul className="mt-3 divide-y divide-border">
          {shown.map((c) => {
            const active = position >= c.start && position < c.end;
            const done = completed.includes(c.i);
            const isOpen = open === c.i;
            return (
              <li key={c.i} className={cn("py-3", active && "-mx-3 rounded-2xl bg-brand-softer px-3")}>
                <div className="flex items-start gap-3">
                  <PlayCircle size={40} playing={active && playing} label={`Play chapter ${c.title}`} onClick={() => (active ? usePlayer.getState().toggle() : play(ep.id, c.start))} />
                  <button type="button" onClick={() => setOpen(isOpen ? null : c.i)} aria-expanded={isOpen} className="flex flex-1 items-start gap-3 text-left">
                    <span className="w-12 shrink-0 pt-0.5 font-semibold text-brand">{ts(c.start)}</span>
                    <span className="flex-1">
                      <span className="block font-bold">{c.title}</span>
                      <span className="block text-sm text-muted">{c.description}</span>
                    </span>
                    <ChevronDown className={cn("mt-1 h-5 w-5 shrink-0 text-subtle transition", isOpen && "rotate-180")} />
                  </button>
                </div>
                {isOpen && (
                  <div className="ml-[3.25rem] mt-3 space-y-3 animate-fade-up">
                    <p className="text-sm text-muted">
                      {ts(c.start)} – {ts(c.end)} · {Math.max(1, Math.round((c.end - c.start) / 60))} min
                    </p>
                    <p className="text-sm">
                      <span className="font-semibold">Takeaway: </span>
                      {ep.takeaways[c.i % ep.takeaways.length].text}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => guard("track your progress", () => toggleChapter(id, c.i))}
                        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold", done ? "bg-success-soft text-success" : "bg-surface-3")}
                      >
                        {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />} {done ? "Completed" : "Mark complete"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openShare({ title: `${ep.title} — ${c.title}`, subtitle: `Chapter at ${ts(c.start)}`, url: `/episode/${id}/chapters#${c.i}` })}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface-3 px-3.5 text-sm font-semibold"
                      >
                        <Share2 className="h-4 w-4" /> Share
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <SoftCard className="mt-4 flex gap-3 p-4">
          <Lightbulb className="h-6 w-6 shrink-0 text-[var(--tint-amber-fg)]" />
          <div>
            <p className="font-bold">Tip</p>
            <p className="text-sm text-muted">Jump to any chapter to listen, or open it to read the summary.</p>
          </div>
        </SoftCard>
      </div>
    </Page>
  );
}
