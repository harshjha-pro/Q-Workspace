"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ChevronDown, Pause, Play, RotateCcw, RotateCw, X, ListMusic, Bookmark } from "lucide-react";
import { getEpisode } from "@/data/episodes";
import { channels } from "@/data/people";
import { cn, ts } from "@/lib/format";
import { useGuard, useLibrary, usePlayer, useUI } from "@/lib/store";
import { Cover, IconButton } from "@/components/ui";

/**
 * Prototype playback engine. Fixtures carry no audio, so playback is simulated with a clock.
 * The real engine (M4) swaps this for an <audio> element driven by the same store, and keeps
 * the Media Session wiring below for lock-screen controls.
 */
export function PlayerEngine() {
  const playing = usePlayer((s) => s.playing);
  const episodeId = usePlayer((s) => s.episodeId);
  const tick = usePlayer((s) => s.tick);
  const last = useRef<number>(0);

  useEffect(() => {
    if (!playing) return;
    last.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      tick((now - last.current) / 1000);
      last.current = now;
    }, 500);
    return () => clearInterval(id);
  }, [playing, tick]);

  // Media Session: lock-screen / notification controls on supporting browsers.
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !episodeId) return;
    const ep = getEpisode(episodeId);
    if (!ep) return;
    const ch = channels.find((c) => c.id === ep.channelId);
    navigator.mediaSession.metadata = new MediaMetadata({ title: ep.title, artist: ch?.name ?? "Podwiser", album: "Podwiser", artwork: [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
    const p = usePlayer.getState();
    navigator.mediaSession.setActionHandler("play", () => usePlayer.setState({ playing: true }));
    navigator.mediaSession.setActionHandler("pause", () => p.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => usePlayer.getState().skip(-15));
    navigator.mediaSession.setActionHandler("seekforward", () => usePlayer.getState().skip(30));
  }, [episodeId]);

  useEffect(() => {
    if (typeof navigator !== "undefined" && "mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  }, [playing]);

  return null;
}

/** Start an episode (optionally at a timestamp). */
export function usePlay() {
  const play = usePlayer((s) => s.play);
  const toast = useUI((s) => s.toast);
  return (episodeId: string, at?: number) => {
    const ep = getEpisode(episodeId);
    if (!ep) return;
    play(episodeId, ep.durationMin * 60, at);
    if (at !== undefined) toast(`Playing from ${ts(at)}`);
  };
}

export function useIsPlaying(episodeId: string) {
  return usePlayer((s) => s.episodeId === episodeId && s.playing);
}

export function MiniPlayer() {
  const { episodeId, playing, position, duration, toggle, setExpanded } = usePlayer();
  const ep = episodeId ? getEpisode(episodeId) : null;
  if (!ep) return null;
  const pct = duration ? (position / duration) * 100 : 0;
  return (
    <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-2 pb-1.5">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-pop)]">
        <button type="button" onClick={() => setExpanded(true)} className="flex w-full items-center gap-3 p-2 pr-14 text-left" aria-label={`Open player: ${ep.title}`}>
          <Cover art={ep.cover} className="h-11 w-11" rounded="rounded-xl" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold">{ep.title}</span>
            <span className="block text-xs text-muted">
              {ts(position)} / {ep.durationMin} min
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="absolute right-2.5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-brand-soft text-brand"
        >
          {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
        </button>
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-surface-3">
          <div className="h-full bg-brand" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

/** Full-screen player: speed & skip controls, chapters, add a moment. */
export function FullPlayer() {
  const { episodeId, playing, position, duration, rate, expanded, toggle, seek, skip, setRate, setExpanded, close } = usePlayer();
  const addMoment = useLibrary((s) => s.addMoment);
  const guard = useGuard();
  const toast = useUI((s) => s.toast);
  const ep = episodeId ? getEpisode(episodeId) : null;
  if (!ep || !expanded) return null;
  const ch = channels.find((c) => c.id === ep.channelId);
  const current = [...ep.chapters].reverse().find((c) => c.start <= position);

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[480px] flex-col bg-navy text-white animate-sheet-up" role="dialog" aria-modal="true" aria-label="Now playing">
      <div className="pt-safe flex h-14 items-center justify-between px-2">
        <IconButton label="Minimise player" tone="onDark" onClick={() => setExpanded(false)}>
          <ChevronDown />
        </IconButton>
        <span className="text-sm font-semibold text-white/70">Now playing</span>
        <IconButton label="Stop and close player" tone="onDark" onClick={close}>
          <X />
        </IconButton>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto px-6 pb-8">
        <Cover art={ep.cover} label={ep.cover.label} labelClass="text-2xl" className="mx-auto mt-4 aspect-square w-full max-w-[320px]" rounded="rounded-3xl" iconClass="h-1/3 w-1/3" />
        <Link href={`/episode/${ep.id}`} onClick={() => setExpanded(false)} className="mt-6 block text-2xl font-extrabold leading-tight">
          {ep.title}
        </Link>
        <p className="mt-1 text-white/70">{ch?.name}</p>
        {current && <p className="mt-2 text-sm text-[#9cc3ff]">Chapter: {current.title}</p>}

        <input
          type="range"
          min={0}
          max={duration}
          value={position}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Seek"
          className="mt-6 w-full accent-[#3b86f5]"
        />
        <div className="flex justify-between text-xs text-white/60">
          <span>{ts(position)}</span>
          <span>-{ts(duration - position)}</span>
        </div>

        <div className="mt-6 flex items-center justify-center gap-8">
          <button type="button" onClick={() => skip(-15)} aria-label="Back 15 seconds" className="relative">
            <RotateCcw className="h-9 w-9" />
            <span className="absolute inset-0 flex items-center justify-center pt-1 text-[10px] font-bold">15</span>
          </button>
          <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="inline-flex h-18 w-18 items-center justify-center rounded-full bg-white text-navy">
            {playing ? <Pause className="h-8 w-8 fill-current" /> : <Play className="ml-1 h-8 w-8 fill-current" />}
          </button>
          <button type="button" onClick={() => skip(30)} aria-label="Forward 30 seconds" className="relative">
            <RotateCw className="h-9 w-9" />
            <span className="absolute inset-0 flex items-center justify-center pt-1 text-[10px] font-bold">30</span>
          </button>
        </div>

        <div className="mt-8">
          <p className="mb-2 text-sm font-semibold text-white/70">Speed</p>
          <div className="flex gap-2">
            {RATES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                aria-pressed={rate === r}
                className={cn("h-9 flex-1 rounded-full text-sm font-bold", rate === r ? "bg-white text-navy" : "bg-white/10 text-white")}
              >
                {r}×
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              guard("save moments", () => {
                addMoment({ episodeId: ep.id, ts: Math.floor(position), quote: current ? current.title : ep.title });
                toast(`Moment saved at ${ts(position)}`);
              })
            }
            className="flex h-12 items-center justify-center gap-2 rounded-full bg-white/10 font-semibold"
          >
            <Bookmark className="h-5 w-5" /> Save moment
          </button>
          <Link href={`/episode/${ep.id}/chapters`} onClick={() => setExpanded(false)} className="flex h-12 items-center justify-center gap-2 rounded-full bg-white/10 font-semibold">
            <ListMusic className="h-5 w-5" /> Chapters
          </Link>
        </div>
        <p className="mt-6 text-center text-xs text-white/50">Prototype: playback is simulated until audio sources are connected.</p>
      </div>
    </div>
  );
}
