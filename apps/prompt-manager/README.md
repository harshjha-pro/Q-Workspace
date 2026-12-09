# Prompt & Project Manager

A private, single-user, installable PWA for managing projects, subprojects, AI prompts, reusable templates,
reference files, AI outputs (with full version history), tasks and notes. It works offline and syncs securely.

This app is fully self-contained in `apps/prompt-manager/`. It has its own server, database, service worker
scope, IndexedDB database (`ppm-workspace-v1`), cache names (`ppm-*`) and cookie (`ppm_sid`), so it does not
interfere with any other app in this repository or on the same domain.

## Quick start (local)

```bash
cd apps/prompt-manager
npm install
npm run build
npm run setup                 # creates the owner account; asks for a temporary password
npm start                     # http://127.0.0.1:8787
```

Sign in as `ayushporwal` with the temporary password. You'll be asked to choose a permanent one straight away.
No password is ever stored in code or configuration; only its Argon2id hash is saved.

For development, run `npm run dev`. This starts the API on :8787 and Vite on :5173 with hot reload.

## What's inside

| Area | Highlights |
|---|---|
| Auth | Single account, no registration, Argon2id, forced first-login password change, rate limiting with progressive lockout, HttpOnly SameSite=Strict cookie bound to the browser, CSRF token, idle timeout, session list and revoke |
| Projects | Projects and one level of subprojects, subprojects can be sorted (name, date created, last modified, recently opened, status) or put in a custom order by drag / arrows, each with its own Overview, Prompts, Collections, Reference / Additional / AI Output files, Tasks, Notes and Activity. Icon and colour or an uploaded display picture, status, tags, favourites, pins, archive, "Create a copy" with a yes / no choice per section (Overview, Subprojects, Prompts, Collections, Reference / Additional files, AI Outputs, Tasks, Notes), trash with restore |
| Prompts | Mandatory and Optional types, titled inputs (e.g. "Company name") that are filled in place when written as `{Company name}` or appended at the end otherwise, required/optional with help text, fill-in forms with live preview, copy completed prompt, version history with compare and restore, reorder, move, save as template |
| Bulk import | Excel (.xlsx) upload or pasted text. One downloadable Excel template with two sheets joined by Prompt ID: **Prompts** (Prompt ID, Prompt Title, Prompt Content, Prompt Type, Description, Tags, Collection, Sequence) and **Inputs** (Prompt ID, Input Title, Required, Description, Options, Allow Other Value). New prompts use references such as P01; an existing permanent ID (e.g. PRAA01) can be updated (new version) or skipped. Inputs with options are saved to the Input Library and linked. A copyable "fill the template with AI" prompt explains both sheets. Preview, validation, duplicate handling (skip / import / rename), collections and sequences, the assigned IDs after import, downloadable error report. Project prompts export to the same Excel format for round-trip editing |
| Input Library | Drop-down choices for prompt inputs (IDs IN001 …): an entry such as "Industry" (SaaS, Retail, Healthcare…) is linked to prompt inputs — explicitly from the prompt editor, or automatically by title — and shown as a drop-down (with an optional "Other…" free value). Bulk import from an Excel template or a pasted list, with "Link to Prompt IDs" (PRAA01, or one input: PRAA01@I02) to add the input to those prompts and link its drop-down; add / replace / skip for existing entries; a copyable AI prompt that lists the inputs your prompts use, with their prompt IDs |
| Permanent IDs | Every project/subproject gets a code (AA, AB … ZZ, AAA), every prompt PR + project code + number (PRAA01), every prompt input an ID within its prompt (PRAA01@I01), library templates TP001, Input Library entries IN001. Assigned by the server, never reused, kept when a prompt moves; shown (and copyable) in lists, prompt pages, the editor and imports; searchable. Existing data gets IDs automatically on upgrade |
| Prompt progress | Tick a prompt as done from the prompt list, the prompt page or the project Overview. Ticking does not create a version or change the prompt's modified date and is logged in activity. Filter To do / Done; the Overview shows a "Prompts done" card (progress bar, mandatory count, next prompts to do) and done counts per subproject. Copies of a project start with prompts not done |
| Templates | Global library, tag filters, favourites, "Use template" creates an independent project copy |
| Collections | Ordered workflows with per-step instructions, a step-by-step runner, progress tracking and resume |
| Prompt packs | Mandatory prompts are always included (locked), optional ones are selectable, inputs are filled, sequence is editable. Copy, TXT or Markdown |
| Files | Three independent categories, multi-file upload (also offline), magic-byte validation, encryption at rest, optional ClamAV scan, versions (minor/major), downloads, in-app preview (PDF, DOCX, XLSX/CSV, PPTX, images, TXT/MD) and side-by-side text comparison |
| Attachment Vault | Every file version across all projects in one list, each linked to where it belongs (Project › Subproject › Category), with search, filters, download and a "latest versions only" toggle |
| Search | SQLite FTS5 across names, prompts, templates, notes and the extracted text of documents and AI outputs, with filters. Falls back to on-device search when offline |
| Offline | Encrypted local replica (AES-256-GCM), outbox sync, field-level conflict detection with a resolver, offline unlock with your password, offline file cache |
| Storage | Local-only, self-hosted or private cloud (S3-compatible), with verified migration between them |
| Theme | White, black and green design with an optional dark mode |
| Backup | Passphrase-encrypted backups, scheduled backups, checksum-verified restore with an automatic safety backup, JSON export |

Deploy it on your own machine or server (SQLite), or on **Vercel with a MySQL database such as Hostinger**
(see section 4b of the guide). See [`docs/INSTALL.md`](docs/INSTALL.md) for deployment, configuration, storage modes and maintenance,
and [`docs/DESIGN.md`](docs/DESIGN.md) for the screen inventory and design system.

## Tests

```bash
npm test          # API test suite: auth, sync and conflicts, files, import, templates, backup and restore
PPM_TEST_DATABASE_URL=mysql://user:pass@127.0.0.1/testdb npm test   # same suite on MySQL/MariaDB
PPM_TEST_SERVERLESS=1 npm test                                      # Vercel code paths
npm run typecheck
```
