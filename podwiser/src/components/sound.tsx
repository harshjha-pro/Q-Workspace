"use client";

import { useEffect, useState } from "react";
import { Headphones, Loader2, Pause, Play, Square, Timer, X } from "lucide-react";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheets";
import { cn } from "@/lib/format";
import { getMood, INTENSITIES, MOODS, type Mood } from "@/lib/moods";
import { pauseSound, playSound, resumeSound, setIntensity, setStopTimer, stopSound, useSound } from "@/lib/sound";

/** Animated level bars shown while a mood plays. */
export function Eq({ on, className }: { on: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-4 items-end gap-[2px]", className)} aria-hidden>
      {[0.6, 1, 0.75].map((h, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom rounded-full bg-current"
          style={{ height: `${h * 100}%`, animation: on ? `eq ${0.7 + i * 0.15}s ease-in-out ${i * 0.1}s infinite` : "none", transform: on ? undefined : "scaleY(0.35)" }}
        />
      ))}
    </span>
  );
}

/** Headphones button that opens the background-sound sheet; shows live bars when playing. */
export function SoundButton({ tone = "plain", className }: { tone?: "plain" | "onDark" | "soft"; className?: string }) {
  const open = useSound((s) => s.openSheet);
  const status = useSound((s) => s.status);
  const active = status === "playing" || status === "loading";
  const t = { plain: "text-text hover:bg-surface-3", onDark: "text-white hover:bg-white/10", soft: "bg-brand-soft text-brand" }[tone];
  return (
    <button type="button" onClick={open} aria-label="Background sound" title="Background sound" className={cn("relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition", t, className)}>
      {active ? <Eq on={status === "playing"} className={tone === "onDark" ? "text-white" : "text-brand"} /> : <Headphones className="h-[1.3rem] w-[1.3rem]" />}
    </button>
  );
}

/** "Read with a mood" button for the Home/Explore header (left of the bell). */
export function MoodButton() {
  const open = useSound((s) => s.openSheet);
  const mood = useSound((s) => s.mood);
  const status = useSound((s) => s.status);
  const m = mood && status !== "idle" ? getMood(mood) : null;
  return (
    <button
      type="button"
      onClick={open}
      aria-label={m ? `Read with a mood: ${m.name}, ${status === "playing" ? "playing" : status === "loading" ? "loading" : "paused"}` : "Read with a mood"}
      title="Read with a mood"
      className={cn("relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition", m ? "" : "hover:bg-surface-3")}
      style={m ? { background: m.color, color: m.ink } : undefined}
    >
      {m ? <Icon name={m.icon} className="h-5 w-5" /> : <Headphones className="h-[1.35rem] w-[1.35rem]" />}
      {m && (
        <span className="absolute -bottom-0.5 -right-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-text text-white ring-2 ring-white">
          <Eq on={status === "playing"} className="h-2 gap-[1px] [&>span]:w-[2px]" />
        </span>
      )}
    </button>
  );
}

/** Spotify "station"-style card for a mood. Tap to play; tap again to pause. */
export function MoodCard({ mood, size = "lg" }: { mood: Mood; size?: "lg" | "sm" }) {
  const current = useSound((s) => s.mood === mood.id);
  const status = useSound((s) => s.status);
  const on = current && (status === "playing" || status === "loading");
  const toggle = () => (current && status === "playing" ? pauseSound() : current && status === "paused" ? resumeSound() : playSound(mood.id));
  if (size === "sm")
    return (
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        className={cn("relative flex h-20 flex-col justify-between overflow-hidden rounded-xl p-3 text-left transition active:scale-[0.98]", on && "ring-[3px] ring-brand ring-offset-2")}
        style={{ background: mood.color, color: mood.ink }}
      >
        <span className="text-[0.95rem] font-extrabold leading-tight">{mood.name}</span>
        <Icon name={mood.icon} className="absolute -bottom-2 -right-2 h-14 w-14 rotate-[-15deg] opacity-30" />
        {on && <Eq on={status === "playing"} className="self-start" />}
      </button>
    );
  return (
    <div className="w-[11.5rem] shrink-0">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        aria-label={`${mood.name} background sound`}
        className="relative block aspect-square w-full overflow-hidden rounded-lg text-left shadow-sm transition active:scale-[0.98]"
        style={{ background: mood.color, color: mood.ink }}
      >
        <span className="absolute right-3 top-3 text-[11px] font-extrabold tracking-[0.18em]">MOOD</span>
        <span className="absolute left-1/2 top-[42%] inline-flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/35">
          <Icon name={mood.icon} className="h-10 w-10" strokeWidth={1.8} />
        </span>
        <span className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <span className="text-[1.6rem] font-black leading-none tracking-tight">{mood.name}</span>
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-[#0e1b33]">
            {on && status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : on ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
          </span>
        </span>
      </button>
      <p className="mt-2 line-clamp-2 text-[0.9rem] leading-snug text-muted">{mood.blurb}</p>
    </div>
  );
}

function IntensityControl() {
  const intensity = useSound((s) => s.intensity);
  return (
    <div role="radiogroup" aria-label="Intensity" className="grid grid-cols-3 rounded-full bg-surface-3 p-1">
      {INTENSITIES.map((i) => (
        <button
          key={i.value}
          type="button"
          role="radio"
          aria-checked={intensity === i.value}
          onClick={() => setIntensity(i.value)}
          className={cn("h-10 rounded-full text-sm font-bold transition", intensity === i.value ? "bg-surface text-brand shadow-sm" : "text-muted")}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

const TIMERS = [0, 15, 30, 60];

export function SoundSheet() {
  const { sheet, closeSheet, mood, status, stopAt } = useSound();
  const [now, setNow] = useState(() => Date.now());
  const [chosen, setChosen] = useState(0);
  useEffect(() => {
    if (!stopAt) return;
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, [stopAt]);
  const left = stopAt ? Math.max(1, Math.round((stopAt - now) / 60000)) : 0;
  const current = mood ? getMood(mood) : null;

  return (
    <Sheet open={sheet} onClose={closeSheet} title="Read with a mood">
      <p className="-mt-2 text-sm text-muted">Play an ambient mood while you read. Podwiser doesn&apos;t play podcast audio; use “Listen on original source” on any episode for that.</p>

      <p className="mt-5 mb-2 text-sm font-bold">Mood</p>
      <div className="grid grid-cols-2 gap-2.5">
        {MOODS.map((m) => (
          <MoodCard key={m.id} mood={m} size="sm" />
        ))}
      </div>

      <p className="mt-5 mb-2 text-sm font-bold">Intensity</p>
      <IntensityControl />

      <p className="mt-5 mb-2 flex items-center gap-1.5 text-sm font-bold">
        <Timer className="h-4 w-4" /> Stop after {stopAt ? <span className="font-medium text-muted">· about {left} min left</span> : null}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {TIMERS.map((t) => {
          const on = stopAt ? t === chosen : t === 0;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setChosen(t);
                setStopTimer(t);
              }} className={cn("h-9 rounded-full text-sm font-semibold", on ? "bg-brand text-white" : "bg-surface-3")}>
              {t === 0 ? "Off" : `${t} min`}
            </button>
          );
        })}
      </div>

      {current && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl p-3" style={{ background: current.color, color: current.ink }}>
          <Icon name={current.icon} className="h-7 w-7" />
          <span className="flex-1 font-bold">{status === "loading" ? `Preparing ${current.name}…` : `${current.name} ${status === "playing" ? "is playing" : "is paused"}`}</span>
          <button type="button" aria-label={status === "playing" ? "Pause" : "Play"} onClick={() => (status === "playing" ? pauseSound() : resumeSound())} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0e1b33]">
            {status === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : status === "playing" ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>
          <button type="button" aria-label="Stop" onClick={stopSound} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/60 text-[#0e1b33]">
            <Square className="h-4 w-4 fill-current" />
          </button>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-subtle">Keeps playing with the screen locked when Podwiser is installed to your Home Screen.</p>
    </Sheet>
  );
}

/** Compact bar docked above the tab bar while a mood is active. */
export function SoundBar() {
  const { mood, status, intensity, openSheet } = useSound();
  if (!mood || status === "idle") return null;
  const m = getMood(mood);
  return (
    <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-2 pb-1.5">
      <div className="flex items-center gap-2 rounded-xl p-2 shadow-[var(--shadow-pop)]" style={{ background: m.color, color: m.ink }}>
        <button type="button" onClick={openSheet} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Open background sound">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/40">
            <Icon name={m.icon} className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-extrabold">{m.name}</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold opacity-80">
              <Eq on={status === "playing"} className="h-3" /> {status === "loading" ? "Preparing…" : `${intensity[0].toUpperCase()}${intensity.slice(1)} intensity`}
            </span>
          </span>
        </button>
        <button type="button" aria-label={status === "playing" ? "Pause background sound" : "Play background sound"} onClick={() => (status === "playing" ? pauseSound() : resumeSound())} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#0e1b33]">
          {status === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : status === "playing" ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
        </button>
        <button type="button" aria-label="Stop and close background sound" title="Stop and close" onClick={stopSound} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/10 text-current hover:bg-black/15">
          <X className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

/** True while the sound bar is visible (pages pad their bottom for it). */
export function useSoundBarVisible() {
  return useSound((s) => !!s.mood && s.status !== "idle");
}
