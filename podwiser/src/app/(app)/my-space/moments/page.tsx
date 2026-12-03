"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Header, Page } from "@/components/chrome";
import { MoreButton, channelOf } from "@/components/episode";
import { Cover, Empty } from "@/components/ui";
import { getEpisode } from "@/data/episodes";
import { date, ts } from "@/lib/format";
import { useLibrary, useUI } from "@/lib/store";

/** Saved Quotes (the mockup's "Bookmarks"): a quote plus where it comes in the original episode. */
export default function Moments() {
  const moments = useLibrary((s) => s.moments);
  const removeMoment = useLibrary((s) => s.removeMoment);
  const toast = useUI((s) => s.toast);
  return (
    <Page>
      <Header title="Saved Quotes" />
      <div className="px-5 pt-3">
        <p className="text-sm text-muted">Quotes you saved from episodes, with where they come in the original.</p>
        {moments.length === 0 && <Empty title="No saved quotes yet">Tap the bookmark on any quote in an episode’s Best Quotes.</Empty>}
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
                        label="Remove quote"
                        onClick={() => {
                          removeMoment(m.id);
                          toast("Quote removed");
                        }}
                      />
                    </div>
                    <p className="text-sm text-muted">&ldquo;{m.quote}&rdquo;</p>
                    <p className="mt-1 text-xs text-subtle">
                      {channelOf(e)?.name} · {date(m.createdAt, { year: false })}
                    </p>
                  </div>
                </div>
                <Link href={`/episode/${e.id}`} className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-brand-soft font-semibold text-brand">
                  Open episode <ArrowRight className="h-4 w-4" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </Page>
  );
}
