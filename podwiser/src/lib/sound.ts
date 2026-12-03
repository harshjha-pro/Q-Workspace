"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { getMood, type Intensity, type MoodId } from "@/lib/moods";

// ---------------------------------------------------------------------------------------------
// Background sound engine.
//
// Each mood is synthesised with an OfflineAudioContext into a seamless 30-second loop, encoded
// as WAV and played through a looping <audio> element. A media element (rather than a live
// AudioContext) is what mobile browsers keep playing when the screen locks, and it gets
// lock-screen controls through the Media Session API. No audio files are shipped or licensed.
// ---------------------------------------------------------------------------------------------

const SR = 32000; // ambient sound doesn't need more, and it keeps each loop ~2 MB
const LOOP = 30; // seconds
const XFADE = 4; // seconds rendered past the loop end and crossfaded into the start
const LEVEL: Record<Intensity, number> = { low: 0.05, medium: 0.085, high: 0.13 }; // target RMS

type Status = "idle" | "loading" | "playing" | "paused";

type SoundState = {
  mood: MoodId | null;
  intensity: Intensity;
  status: Status;
  sheet: boolean;
  stopAt: number | null;
  openSheet: () => void;
  closeSheet: () => void;
};

export const useSound = create<SoundState>()(
  persist(
    (set) => ({
      mood: null,
      intensity: "medium",
      status: "idle",
      sheet: false,
      stopAt: null,
      openSheet: () => set({ sheet: true }),
      closeSheet: () => set({ sheet: false }),
    }),
    {
      name: "pw-sound",
      // Remember only the preferred intensity; never resume "playing" (browsers block autoplay anyway).
      partialize: (s) => ({ intensity: s.intensity }),
      merge: (persisted, current) => ({ ...current, intensity: (persisted as { intensity?: Intensity })?.intensity ?? current.intensity }),
      storage: createJSONStorage(() => {
        try {
          return localStorage;
        } catch {
          return sessionStorage;
        }
      }),
    },
  ),
);

// ---------------------------------------------------------------- synthesis helpers

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = OfflineAudioContext;

function noiseBuffer(ctx: Ctx, kind: "white" | "pink" | "brown", rand: () => number) {
  const buf = ctx.createBuffer(1, ctx.length, SR);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = rand() * 2 - 1;
    if (kind === "white") d[i] = w * 0.5;
    else if (kind === "brown") {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else {
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  }
  return buf;
}

function noise(ctx: Ctx, out: AudioNode, kind: "white" | "pink" | "brown", rand: () => number, opts: { gain: number; type?: BiquadFilterType; freq?: number; q?: number; lfoRate?: number; lfoDepth?: number }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, kind, rand);
  const g = ctx.createGain();
  g.gain.value = opts.gain;
  let node: AudioNode = src;
  if (opts.type) {
    const f = ctx.createBiquadFilter();
    f.type = opts.type;
    f.frequency.value = opts.freq ?? 1000;
    f.Q.value = opts.q ?? 0.7;
    src.connect(f);
    node = f;
  }
  node.connect(g).connect(out);
  if (opts.lfoRate) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = opts.lfoRate;
    depth.gain.value = opts.gain * (opts.lfoDepth ?? 0.5);
    lfo.connect(depth).connect(g.gain);
    lfo.start();
  }
  src.start();
}

/** Sustained chord with slow attack/release, filtered, slightly detuned for width. */
function pad(ctx: Ctx, out: AudioNode, freqs: number[], startAt: number, durAt: number, gain: number, cutoff: number) {
  // Clamp to t=0: anything before the loop start is covered by the tail crossfade.
  const start = Math.max(0, startAt);
  const dur = durAt - (start - startAt);
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  const a = Math.min(2, dur / 3);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + a);
  g.gain.setValueAtTime(gain, start + dur - a);
  g.gain.linearRampToValueAtTime(0, start + dur);
  f.connect(g).connect(out);
  for (const hz of freqs) {
    for (const [type, det] of [["triangle", -4], ["sawtooth", 5]] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz;
      o.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = (type === "sawtooth" ? 0.25 : 0.6) / freqs.length;
      o.connect(og).connect(f);
      o.start(start);
      o.stop(start + dur + 0.1);
    }
  }
}

function drone(ctx: Ctx, out: AudioNode, hz: number, gain: number, lfoRate = 0) {
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.value = gain;
  o.connect(g).connect(out);
  if (lfoRate) {
    const lfo = ctx.createOscillator();
    const d = ctx.createGain();
    lfo.frequency.value = lfoRate;
    d.gain.value = gain * 0.6;
    lfo.connect(d).connect(g.gain);
    lfo.start();
  }
  o.start();
}

function pluck(ctx: Ctx, out: AudioNode, hz: number, t: number, gain: number, decay = 0.5, type: OscillatorType = "sine") {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + decay + 0.05);
}

function chime(ctx: Ctx, out: AudioNode, hz: number, t: number, gain: number) {
  pluck(ctx, out, hz, t, gain, 3.5);
  pluck(ctx, out, hz * 2.76, t, gain * 0.25, 1.8);
}

function thump(ctx: Ctx, out: AudioNode, t: number, gain: number) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(90, t);
  o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.4);
}

function burst(ctx: Ctx, out: AudioNode, buf: AudioBuffer, t: number, dur: number, gain: number, type: BiquadFilterType, freq: number, q = 1) {
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.01, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, (t * 7.3) % 20);
  s.stop(t + dur + 0.05);
}

function bird(ctx: Ctx, out: AudioNode, t: number, gain: number, rand: () => number) {
  const base = 2200 + rand() * 1800;
  const notes = 2 + Math.floor(rand() * 4);
  for (let i = 0; i < notes; i++) {
    const s = t + i * (0.09 + rand() * 0.08);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(base * (1 + rand() * 0.2), s);
    o.frequency.exponentialRampToValueAtTime(base * (0.7 + rand() * 0.6), s + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(gain, s + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.08);
    o.connect(g).connect(out);
    o.start(s);
    o.stop(s + 0.1);
  }
}

const N = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// ---------------------------------------------------------------- mood recipes

function compose(ctx: Ctx, out: AudioNode, mood: MoodId, k: 0 | 1 | 2) {
  const rand = rng(mood.length * 7919 + k * 31);
  const at = () => rand() * LOOP;
  const white = noiseBuffer(ctx, "white", rand);
  const brown = noiseBuffer(ctx, "brown", rand);

  switch (mood) {
    case "motivational": {
      // C - Am - F - G, 7.5 s each; arpeggio in 8ths at 96 bpm divides the loop exactly.
      const chords = [[48, 55, 64, 62], [45, 52, 60, 64], [41, 48, 57, 60], [43, 50, 59, 62]];
      chords.forEach((c, i) => pad(ctx, out, c.map(N), i * 7.5 - 0.75, 9, 0.5, 900 + k * 700));
      chords.forEach((c, i) => pad(ctx, out, c.map(N), LOOP + i * 7.5 - 0.75, 9, 0.5, 900 + k * 700));
      if (k >= 1) {
        const step = 60 / 96 / 2;
        for (let n = 0; n < (LOOP + XFADE) / step; n++) {
          const c = chords[Math.floor((n * step) / 7.5) % 4];
          pluck(ctx, out, N(c[n % 4] + 24), n * step, 0.08 + k * 0.03, 0.45, "triangle");
        }
      }
      if (k === 2) {
        const beat = 60 / 96;
        for (let n = 0; n < (LOOP + XFADE) / beat; n++) {
          thump(ctx, out, n * beat, 0.35);
          burst(ctx, out, white, n * beat + beat / 2, 0.06, 0.05, "highpass", 7000);
        }
      }
      break;
    }
    case "reading": {
      noise(ctx, out, "brown", rand, { gain: 0.5 + k * 0.15, type: "lowpass", freq: 450 + k * 150 });
      if (k >= 1) {
        pad(ctx, out, [45, 52, 55, 60, 59].map(N), 0, LOOP + XFADE + 1, 0.18, 700);
        for (let i = 0; i < 3 + k * 2; i++) chime(ctx, out, N([69, 72, 74, 76, 79][Math.floor(rand() * 5)]), at(), 0.05);
      }
      if (k === 2) noise(ctx, out, "pink", rand, { gain: 0.25, type: "bandpass", freq: 3000, q: 0.4 });
      break;
    }
    case "focus": {
      noise(ctx, out, "pink", rand, { gain: 0.55 + k * 0.15, type: "lowpass", freq: 1100 + k * 700, lfoRate: 1 / 15, lfoDepth: 0.15 });
      drone(ctx, out, N(38), 0.12 + k * 0.04, 1 / 10);
      drone(ctx, out, N(45), 0.08 + k * 0.03, 1 / 7.5);
      if (k === 2) drone(ctx, out, N(50), 0.05, 1 / 6);
      break;
    }
    case "calm": {
      noise(ctx, out, "brown", rand, { gain: 0.6, type: "lowpass", freq: 600 + k * 250, lfoRate: 1 / 7.5, lfoDepth: 0.85 });
      noise(ctx, out, "pink", rand, { gain: 0.12 + k * 0.05, type: "highpass", freq: 1500, lfoRate: 1 / 7.5, lfoDepth: 0.9 });
      for (let i = 0; i < [3, 6, 10][k]; i++) chime(ctx, out, N([72, 74, 76, 79, 81, 84][Math.floor(rand() * 6)]), at(), 0.04 + k * 0.01);
      if (k >= 1) pad(ctx, out, [48, 55, 64].map(N), 0, LOOP + XFADE + 1, 0.12, 600);
      break;
    }
    case "sleepy": {
      noise(ctx, out, "brown", rand, { gain: 0.55 + k * 0.1, type: "lowpass", freq: 260 + k * 80, lfoRate: 1 / 10, lfoDepth: 0.4 });
      drone(ctx, out, N(41), 0.1, 1 / 10);
      if (k >= 1) drone(ctx, out, N(48), 0.06, 1 / 15);
      if (k === 2) pad(ctx, out, [41, 48, 53, 57].map(N), 0, LOOP + XFADE + 1, 0.1, 400);
      break;
    }
    case "rain": {
      noise(ctx, out, "white", rand, { gain: 0.18 + k * 0.08, type: "bandpass", freq: 2400, q: 0.5 });
      noise(ctx, out, "pink", rand, { gain: 0.35 + k * 0.1, type: "lowpass", freq: 3500 });
      for (let i = 0; i < [60, 150, 300][k]; i++) burst(ctx, out, white, at(), 0.02 + rand() * 0.03, 0.1 + rand() * 0.15, "bandpass", 1800 + rand() * 4000, 2);
      if (k === 2) {
        burst(ctx, out, brown, 11, 7, 1.2, "lowpass", 140);
        burst(ctx, out, brown, 24.5, 5, 0.7, "lowpass", 110);
      }
      break;
    }
    case "forest": {
      noise(ctx, out, "pink", rand, { gain: 0.4 + k * 0.12, type: "bandpass", freq: 550, q: 0.6, lfoRate: 1 / 10, lfoDepth: 0.6 });
      for (let i = 0; i < [4, 8, 14][k]; i++) bird(ctx, out, at(), 0.05 + rand() * 0.04, rand);
      if (k === 2) noise(ctx, out, "white", rand, { gain: 0.06, type: "highpass", freq: 2500, lfoRate: 3, lfoDepth: 0.3 });
      break;
    }
  }
}

// ---------------------------------------------------------------- render + encode

async function renderLoop(mood: MoodId, intensity: Intensity): Promise<Float32Array> {
  const total = Math.ceil((LOOP + XFADE) * SR);
  const ctx = new OfflineAudioContext(1, total, SR);
  const master = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  compose(ctx, master, mood, intensity === "low" ? 0 : intensity === "medium" ? 1 : 2);
  const r = (await ctx.startRendering()).getChannelData(0);

  // Seamless loop: equal-power crossfade of the rendered tail into the head.
  const L = LOOP * SR;
  const F = XFADE * SR;
  const out = new Float32Array(L);
  for (let i = 0; i < L; i++) {
    if (i < F) {
      const x = i / F;
      out[i] = r[i] * Math.sin((x * Math.PI) / 2) + r[i + L] * Math.cos((x * Math.PI) / 2);
    } else out[i] = r[i];
  }
  // Loudness-match moods at each intensity, without clipping.
  let sum = 0;
  let peak = 0;
  for (const v of out) {
    sum += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  const rms = Math.sqrt(sum / L) || 1;
  const gain = Math.min(LEVEL[intensity] / rms, 0.95 / (peak || 1));
  for (let i = 0; i < L; i++) out[i] *= gain;
  return out;
}

function wavUrl(samples: Float32Array) {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, SR, true);
  v.setUint32(28, SR * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

// ---------------------------------------------------------------- playback

const cache = new Map<string, string>();
let audio: HTMLAudioElement | null = null;
let silent: string | null = null;
let token = 0;
let stopTimer: ReturnType<typeof setTimeout> | null = null;

function element() {
  if (audio) return audio;
  audio = new Audio();
  audio.loop = true;
  audio.preload = "auto";
  audio.setAttribute("playsinline", "");
  // Keep state honest when the OS pauses us (headphones unplugged, a call, etc.).
  audio.addEventListener("pause", () => {
    if (useSound.getState().status === "playing") useSound.setState({ status: "paused" });
  });
  audio.addEventListener("play", () => {
    if (useSound.getState().status === "paused") useSound.setState({ status: "playing" });
  });
  return audio;
}

function mediaSession(mood: MoodId, intensity: Intensity) {
  if (!("mediaSession" in navigator)) return;
  const m = getMood(mood);
  navigator.mediaSession.metadata = new MediaMetadata({
    title: `${m.name} · ${intensity[0].toUpperCase()}${intensity.slice(1)}`,
    artist: "Podwiser background sound",
    artwork: [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }],
  });
  navigator.mediaSession.setActionHandler("play", () => resumeSound());
  navigator.mediaSession.setActionHandler("pause", () => pauseSound());
  navigator.mediaSession.setActionHandler("stop", () => stopSound());
}

/** Start (or switch to) a mood. Call from a tap handler: the first line unlocks audio on iOS. */
export async function playSound(mood: MoodId, intensity = useSound.getState().intensity) {
  const a = element();
  if (a.paused) {
    // Unlock playback inside the user's tap; the real loop replaces this once it's rendered.
    if (!silent) silent = wavUrl(new Float32Array(SR / 10));
    a.src = silent;
    a.play().catch(() => {});
  }
  const my = ++token;
  useSound.setState({ mood, intensity, status: "loading" });
  const key = `${mood}:${intensity}`;
  let url = cache.get(key);
  try {
    if (!url) {
      url = wavUrl(await renderLoop(mood, intensity));
      cache.set(key, url);
    }
  } catch (err) {
    console.warn("[podwiser] background sound render failed", err);
    if (my === token) {
      a.pause();
      useSound.setState({ mood: null, status: "idle" });
    }
    return;
  }
  if (my !== token) return; // a newer choice replaced this one
  a.src = url;
  try {
    await a.play();
    useSound.setState({ status: "playing" });
    mediaSession(mood, intensity);
  } catch (err) {
    console.warn("[podwiser] background sound play() was blocked", err);
    if (my === token) useSound.setState({ status: "paused" });
  }
}

export function pauseSound() {
  audio?.pause();
  useSound.setState({ status: "paused" });
}

export function resumeSound() {
  const { mood, intensity } = useSound.getState();
  if (!mood) return;
  if (audio && audio.src && cache.get(`${mood}:${intensity}`) === audio.src) {
    audio.play().then(() => useSound.setState({ status: "playing" })).catch(() => {});
  } else playSound(mood, intensity);
}

export function stopSound() {
  token++;
  audio?.pause();
  if (stopTimer) clearTimeout(stopTimer);
  stopTimer = null;
  useSound.setState({ mood: null, status: "idle", stopAt: null });
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
}

export function setIntensity(intensity: Intensity) {
  const { mood, status } = useSound.getState();
  useSound.setState({ intensity });
  if (mood && (status === "playing" || status === "loading")) playSound(mood, intensity);
}

/** Stop automatically after `minutes` (0 clears the timer). */
export function setStopTimer(minutes: number) {
  if (stopTimer) clearTimeout(stopTimer);
  stopTimer = null;
  if (!minutes) return useSound.setState({ stopAt: null });
  const at = Date.now() + minutes * 60000;
  useSound.setState({ stopAt: at });
  stopTimer = setTimeout(stopSound, minutes * 60000);
}
