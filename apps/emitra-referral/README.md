# eMitra Referral Workspace (PWA)

Standalone Progressive Web App for RTO registration referrals, built from
*eMitra Referral Workspace – Plan v2*. It is fully self-contained in
`apps/emitra-referral/` (own `package.json`, service worker, manifest and
storage keys prefixed `emr`), so it does not touch any other app or PWA.

| Area | Base route | Bottom navigation |
| --- | --- | --- |
| Common login & access (screens 1–9) | `/welcome`, `/login`, … | – |
| eMitra Partner (10–57, 127–130) | `/partner` | Home · Referrals · New · Money · Profile |
| Admin & staff (58–126) | `/admin` | Dashboard · Queue · Settlements · Search · More |
| Public customer tracking (34) | `/track/[token]` | – |

`/screens` lists all 130 planned screens with their routes. A screen that has
not been built yet shows a placeholder from `src/lib/screens.ts`; adding a real
`page.tsx` at that route replaces the placeholder.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # business-rule tests
npm run build
```

## Business rules (src/lib)

| Rule | Where |
| --- | --- |
| Rate order: partner+service → partner → service default → global 20% | `commission.ts` `resolveRate` |
| Commission on the service fee only, never the government fee | `commission.ts` `commissionOn` |
| Rate locked when the referral is submitted | `commission.ts` `snapshotLine`; DB trigger `lock_referral_rates` |
| Monday–Sunday weeks (IST), statement every Monday | `week.ts`, `settlement.ts` |
| Net = collected − commission ± reversals + brought forward | `settlement.ts` `buildStatement` |
| Minimum settlement ₹0 (configurable), carry forward below it | `settlement.ts`, `settings.ts` |
| 3-day grace before overdue | `settlement.ts` `isOverdue` |
| Partner document access ends 90 days after completion | `documents.ts`; RLS `partner_docs` |
| Archived documents admin-only; all access audited | RLS `admin_docs`, `audit_log` |
| Partners see only their own centre | RLS on every table |

Money is integer paise throughout.

## Backend

`supabase/migrations/0001_init.sql` holds the schema, the row-level security
policies, the rate resolver, the trigger that locks rates on submission, and
`public_tracking()` (masked, no-login tracking). The app runs on placeholder
data until `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set
(see `.env.example`).

## Design

Colours and fonts are tokens in `src/app/globals.css` (`@theme`). They are
placeholders until the UI reference images are applied.
