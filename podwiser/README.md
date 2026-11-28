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

## Map

| Path | What |
|---|---|
| `src/app/(auth)` | Splash, welcome, sign up / in, reset, verify, onboarding (3 steps), install guide |
| `src/app/(app)` | Everything behind the tab bar: home, explore, search, episode (12 sections), people, channels, My Space, community, notifications, reminders, profile, settings |
| `src/components` | Design system (`ui.tsx`), chrome (header, tab bar), player, sheets (share, sign-up prompt, report), visuals (mind maps, charts) |
| `src/data` | Fictional fixtures shaped like the planned Supabase schema |
| `src/lib` | Store, search (client stand-in for Postgres FTS), calendar (.ics), push helpers |

## Prototype stand-ins (replaced in later milestones)

- Playback is simulated (no audio in fixtures); Media Session wiring is real. → M4
- Sign-in, verification and 2FA are mocked. → M2 (Supabase Auth)
- PDFs, outbound links, photo uploads show a toast. → M3
- Push permission is requested for real; delivery arrives with M8.

## Design decisions applied

One topic taxonomy everywhere; tagline "Listen. Learn. Take Action."; dark header inside episodes only; tab highlight follows where you came from; Playlists (private) vs Collections (public); bookmark icon = Save, timestamp saves = Moments; one resource-type list; Google Keep → share/copy; calendar via .ics + Google link; Apple sign-in on both auth screens; Log out added; Report/Block on community content; sample stats labelled as sample data.
