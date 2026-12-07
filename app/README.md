# Digifluence Work Tracker (PWA)

Mobile-first, installable, offline-capable work tracker for **Employees** and **Admins**, built from the
*Digifluence Work Tracker V1 Spec* and *Developer-Ready Spec* (35 screens: E1–E15, A1–A20).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/ (static — host anywhere)
npm run preview
```

Open on a phone and use **Add to Home Screen** to install.

## Login (pilot)
Tap-to-login: pick your name on the login screen — no password. Offboarded accounts are shown but blocked.
Demo data is seeded on first run (admin **Priya Admin**, employees John Davis, Sarah Miller, …;
Meera Iyer shows the "Allocations Pending" state; Kiran Rao is offboarded).

## Data & sync
* **Local mode** (default, no config): data lives on the device in IndexedDB.
* **Cloud mode** (Supabase): every phone shares the same data in real time; work logged offline gets a
  *Pending Sync* badge and uploads automatically when back online.
  1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor.
  2. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then build.
     (Admin → Settings → Cloud Sync can also set this per device.)
  3. The first device to connect to an empty database seeds the demo data.

> ⚠️ Because tap-to-login has no passwords, the pilot RLS policies let the anon key read/write all tables.
> Switch to Supabase Auth + per-user policies before real login goes live.

## Business rules implemented
| Area | Rule |
|---|---|
| Hours | 0–8 h per entry, minutes 0/15/30/45; never blocks on allocation, warns "Allocation exceeded by X h" |
| Weekly lock | Admin-set day/time (default Sun 4:00 PM). Fri–Sun cutoffs lock that week; Mon–Thu lock the previous week. Admin can extend a single week. |
| Corrections | Locked entries → Request Correction (change / add missing / remove) → Admin approves & it's applied as an attributed Admin edit |
| Project health | On Track < 100 %, At Risk 100–110 %, Over Budget ≥ 110 %, Completed when archived (thresholds 70/85/100/110 %) |
| Calendar | Logged / Partial-Missing / Leave / Locked; approved leave always wins; future days neutral |
| Audit | Every change records who and when; Admin edits show "Modified by Admin — Name" |
| Applause | Confirm before sending; cannot be edited or revoked (also enforced by a DB trigger) |

### Spec gaps filled (agreed before build)
Optional "mark stage complete" toggle (feeds *Stages Completed*), per-stage planned durations (feeds Gantt),
in-app notifications screen, defined correction-request form, retro-leave window and long-open-ticket
threshold in Settings, weekend toggle in Week View.
