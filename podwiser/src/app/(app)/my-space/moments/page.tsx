"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { MoreButton, channelOf } from "@/components/episode";
import { usePlay } from "@/components/player";
import { Cover, Empty } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { date, ts } from "@/lib/format";
import { useLibrary, useUI } from "@/lib/store";

/** Saved moments (the mockup's "Bookmarks"): a timestamp plus the quote at that point. */
export default function Moments() {
  const moments = useLibrary((s) => s.moments);
  const removeMoment = useLibrary((s) => s.removeMoment);
  const toast = useUI((s) => s.toast);
  const play = usePlay();
  return (
    <Page>
      <Header title="Moments" />
      <div className="px-5 pt-3">
        <p className="text-sm text-muted">Moments you saved while listening. Tap one to play from that point.</p>
        {moments.length === 0 && <Empty title="No moments yet">Open the player and tap “Save moment” at any point.</Empty>}
        <ul className="mt-3 space-y-3">
          {moments.map((m) => {
            const e = getEpisode(m.episodeId);
            if (!e) return null;
            return (
              <li key={m.id} className="rounded-2xl bg-surface p-3 shadow-[var(--shadow-card)]">
                <div className="flex gap-3">
                  <div className="relative">
                    <Cover art={e.cover} className="h-20 w-24" rounded="rounded-xl" />
                    <span className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1.5 text-xs font-bold text-white">{ts(m.ts)}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between">
                      <Link href={`/episode/${e.id}`} className="font-bold leading-snug">
                        {e.title}
                      </Link>
                      <MoreButton
                        label="Remove moment"
                        onClick={() => {
                          removeMoment(m.id);
                          toast("Moment removed");
                        }}
                      />
                    </div>
                    <p className="text-sm text-muted">&ldquo;{m.quote}&rdquo;</p>
                    <p className="mt-1 text-xs text-subtle">
                      {channelOf(e)?.name} · {date(m.createdAt, { year: false })}
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => play(e.id, m.ts)} className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand-soft font-semibold text-brand">
                  <Play className="h-4 w-4 fill-current" /> Play from {ts(m.ts)}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
