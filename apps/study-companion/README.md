# Study Companion (PWA)

Offline-first study tracker for the RPSC School Lecturer (Commerce) plan.
Self-contained app: its own `package.json`, build and deploy. Nothing outside this folder is used.

## Run

```bash
cd apps/study-companion
npm install
npm run dev        # http://localhost:5173 (no service worker in dev)
npm test           # Vitest: domain tests
npm run build      # typecheck + production build into dist/
npm run preview    # serve dist/ with the service worker (test offline/install here)
```

To try it on a phone on the same Wi-Fi: `npm run build && npx vite preview --host`, then open the
shown network URL. Install and offline need HTTPS, so use a real deploy for A1.

## Deploy (static)

Vercel / Netlify / Cloudflare Pages: set the project **root directory** to `apps/study-companion`,
build command `npm run build`, output directory `dist`. Routing is hash-based (`#/topics/P2-3`),
so no rewrites are needed.

## Layout

```
src/seed/        topics.seed.json (the provided seed + a "subject" per topic)
src/domain/      pure functions only (dates, seed, progress, topic list, calendar …)
src/data/        Dexie database, seed loader, actions with undo
src/screens/     Today, Topics, Topic Detail, placeholders for later milestones
src/components/  app bar, tab bar, sheet, toast, topic row, icons (inline SVG)
src/pwa/         update prompt
tests/           Vitest tests for src/domain
```

All scheduling and status logic lives in `src/domain` as pure functions with tests.
