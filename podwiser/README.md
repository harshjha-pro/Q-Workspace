# Podwiser PWA

Listen. Learn. Take Action. A progressive web app for discovering podcast episodes, understanding them, and turning ideas into action.

**Status: M0 + M1 (clickable prototype).** All 63 designed screens plus the missing ones, running on fictional sample data stored on the device. No backend yet.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000 (service worker disabled in dev)
npm run build && npm start   # production build with the service worker
```

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind CSS v4
- Serwist service worker (`src/app/sw.ts`): offline app shell, `/offline` fallback, web-push handlers
- Zustand for state (`src/lib/store.ts`), persisted to localStorage as the offline-first cache
- Lucide icons, `html-to-image` for "Save as Image" and quote cards
- Background sound (`src/lib/sound.ts`): 7 moods × 3 intensities, synthesised in the browser with an OfflineAudioContext into seamless 30 s WAV loops, played through a looping `<audio>` element with Media Session controls. No audio files, nothing to license.

## Map

| Path | What |
|---|---|
| `src/app/(auth)` | Splash, welcome, sign up / in, reset, verify, onboarding (3 steps), install guide |
| `src/app/(app)` | Everything behind the tab bar: home, explore, search, episode (12 sections), people, channels, My Space, community, notifications, reminders, profile, settings |
| `src/components` | Design system (`ui.tsx`), chrome (header, tab bar), player, sheets (share, sign-up prompt, report), visuals (mind maps, charts) |
| `src/data` | Fictional fixtures shaped like the planned Supabase schema |
| `src/lib` | Store, search (client stand-in for Postgres FTS), calendar (.ics), push helpers |

## Prototype stand-ins (replaced in later milestones)

- Sign-in, verification and 2FA are mocked. → M2 (Supabase Auth)
- PDFs, outbound links, photo uploads show a toast. → M3
- Push permission is requested for real; delivery arrives with M8.

## Design decisions applied

- **No podcast audio.** Podwiser is read-first: episodes open with "Start Reading", timestamps are static references into the original episode, and "Listen on the original source" links out. The only audio is optional background sound (Motivational, Reading, Deep Focus, Calm, Sleepy, Cozy Rain, Forest at Low / Medium / High, with a stop-after timer).
- **Light mode only.** Home and Explore follow a Spotify-style layout: filter chips, large-cover shelves, topic mixes, and a colourful Browse All grid.

One topic taxonomy everywhere; tagline "Listen. Learn. Take Action."; dark header inside episodes only; tab highlight follows where you came from; Playlists (private) vs Collections (public); bookmark icon = Save, timestamp saves = Moments; one resource-type list; Google Keep → share/copy; calendar via .ics + Google link; Apple sign-in on both auth screens; Log out added; Report/Block on community content; sample stats labelled as sample data.
