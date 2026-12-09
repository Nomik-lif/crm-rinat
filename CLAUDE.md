# CLAUDE.md — CRM-4-Rinat

This file is read automatically by Claude Code at the start of every session.
It replaces re-explaining the project each time. Keep it up to date.

---

## 1. Project Overview

A custom CRM for Rinat's private shiatsu clinic in Binyamina.
- **Stack:** Next.js 14 App Router + Supabase + Cloudflare Pages
- **Repo:** `Nomik-lif/crm-rinat` on GitHub
- **Full PRD:** `docs/PRD.md` in this repo (also at `claude/PRD-v0.2.md` in the Claude project CRM-4-Rinat)
- **Full schema:** `claude/schema-draft.md` in the Claude project
- **UI language:** Hebrew (RTL) — all user-facing text in Hebrew, code/comments in English

---

## 2. Hard Security Rules — NEVER violate these

- **Secrets go in `.env.local` — NEVER committed to git.** `.env.local` is in `.gitignore`.
- **`SUPABASE_SERVICE_ROLE_KEY` is server-side only** — never `NEXT_PUBLIC_`, never in client code.
- **All client data: Soft Delete only.** No physical deletion of client records. Ever.
  - Pattern: `deleted_at TIMESTAMPTZ`, `deleted_by UUID`, `deletion_reason TEXT`
  - All reads: `WHERE deleted_at IS NULL`
  - One exception, decided 2026-12-08: client profile picture **files** (storage bucket `client-photos`) are
    physically deleted when replaced, re-cropped or removed. The client record itself is never deleted.
- **Send instructions in English only** to avoid RTL/LTR display issues in this file and code comments.
- **Schema changes via CLI migrations only** (`supabase/migrations/*.sql`). Never change schema via Supabase Dashboard UI.

---

## 3. Cloudflare / Next.js — Critical Constraint

This project uses `@cloudflare/next-on-pages` (OpenNext adapter). **Do NOT migrate to vinext.**

- The Cloudflare skill recommends vinext for NEW projects, but explicitly says:
  _"Preserve existing OpenNext setups during unrelated maintenance."_
- Our setup works. Do not touch it unless the user explicitly asks to migrate.
- Build output: `.vercel/output/static` → deployed via Cloudflare Pages from GitHub.
- Config: `wrangler.toml` at repo root.

---

## 4. Environments

| | Production | Development |
|---|---|---|
| URL | `rinat.lifshits.cc` | `dev.rinat.lifshits.cc` |
| Supabase project ID | `qzyyofvgxiliuonutrao` | `ggtdotmxseqoptnvwfpk` |
| Cloudflare deploy from | branch `main` | branch `develop` |
| Data | Real client data | Imported legacy data (real names) + test data. Only records named `XXX_` are safe to change or delete freely |
| Env vars | Cloudflare Pages Production vars | Cloudflare Pages Preview vars |

---

## 5. Git Branching

- `main` — Production only. Never commit directly.
- `develop` — All ongoing work. Base for all feature branches.
- `feature/XXX` — Specific feature branch.
- `hotfix/XXX` — Urgent Production fix.
- PR required for every merge to `develop` and `main`.

---

## 6. MVP Scope (what to build now)

### ✅ BUILD — active UI + DB
- `clients` table + full client card UI
- `treatment_types` table + management
- `treatments` table + treatment entry form with inline warnings
- `vouchers` table — **manual entry only** (no PDF generation, no email from CRM)
- Public website — **basic static pages only** (about, services, contact)
- Dashboard — KPIs + 4 alerts only:
  1. Expired/expiring vouchers (7 and 30 days)
  2. Birthdays this week
  3. Missing medical questionnaire
  4. Incomplete client card (mandatory fields missing)
- Query Chatbot — read only, on the Control Panel: the fixed question types in `src/lib/chat/intents.ts`
- Basic reports: income by month, treatments by type, active vouchers count

### 🔲 DB ONLY — tables in Supabase, no UI in MVP
`packages`, `package_sessions`, `appointments`, `medical_questionnaires`,
`questionnaire_tokens`, `clinic_settings`, `receipts`, `audit_log`, `agent_conversations`

### ❌ NOT in MVP
- Automated voucher PDF generation (v1.1)
- Digital medical questionnaire UI (v1.1)
- Online appointment booking (v1.1)
- Action agents / write agents (v1.1)
- WhatsApp / Instinct bridge (v2.1)
- Tax invoices (2027)

---

## 7. Key Design Decisions

- **Payment methods** (TEXT field): `cash | credit | bit | paybox | transfer | voucher | package`
- **`treatments.is_locked`** = financial lock only. Price/payment fields immutable when true; therapist notes remain editable.
- **Tax status**: currently `osek_patur`. System must support both `osek_patur` and `osek_murshe`. See `clinic_settings.tax_status`.
- **Timestamps**: always `TIMESTAMPTZ` stored UTC, displayed in `Asia/Jerusalem`.
- **Imported records**: importable tables carry `import_source` (NULL = created in the CRM), `imported_at` and `legacy_ref`. No separate boolean. Imported clients raise no missing-detail reminders, but required fields (first and last name) still apply to them. `treatment_types` has no mark. Add the same columns when a new table gets an import.
- **Client state**: archiving (soft delete) is the only way to take a client out of use. `clients.is_active` is retired and unused (treatment types still use their own `is_active`).
- **Links**: use `@/components/ui/AppLink`, never `next/link` directly (pre-loading trips the sign-in rate limit; a test enforces this).
- **Imported treatments** may have no price or payment method (unknown in the source). They stay editable that way and are never filled with guesses.
- **Client names**: `clients.alternative_names` (TEXT[]) holds informal names; every client search must include them.
- **Legacy name lists and other real data** go in `.local/` only, never in git.
- **Fuzzy name matching**: use `pg_trgm` (Postgres) or `Fuse.js` (client). Show suggestions, never block.
- **All validations on treatment entry** are warnings only (not blocking). User can override.
- **`medical_questionnaires`**: one record per client (`UNIQUE(client_id)`), updated in-place.
- **`questionnaire_tokens`**: time-limited signed tokens for public questionnaire submission — allows unauthenticated client to fill form without RLS bypass. Partial index: `WHERE used_at IS NULL`.

---

## 8. File Structure Conventions

```
/
├── CLAUDE.md                  <- this file
├── docs/
│   └── PRD.md                 <- full PRD for Claude Code + GitHub
├── supabase/
│   └── migrations/            <- all schema changes as .sql files
├── src/
│   └── app/
│       ├── (public)/          <- client website (no auth)
│       └── (admin)/admin/     <- management system (protected)
├── .env.local                 <- secrets (NEVER commit)
├── wrangler.toml              <- Cloudflare Pages config
└── .gitignore                 <- must include .env.local
```

---

## 9. Code Conventions

- TypeScript strict mode — no `any`
- Tailwind CSS — mobile-first, RTL-aware
- Server Components by default; `'use client'` only when necessary
- Error messages shown to Rinat — in Hebrew, friendly (not "Error 500")
- Every non-trivial function — comment in English explaining what and why
- Toast notifications for action confirmations
- Skeleton loaders (not generic spinners)
- Modal before delete / irreversible actions

---

## 10. AI Agent Rules (for when agents are built)

- Query Chatbot (MVP): the model only picks a question type; fixed code reads the data and writes the answer. Names and voucher numbers are masked before the model call. No free SQL, no writes, never treatment summaries/notes or medical data. Design: `docs/superpowers/specs/2026-12-08-chatbot-design.md`. Before changing the model or prompt, re-run the questions in `src/lib/chat/hebrew-cases.json` (pass: 90%).
- Data entry agents: always two-stage — preview card → physical button click. Never act on conversational "yes".
- Idempotency key on every agent write request.
- `agent_conversations` table: written async after conversation ends. Failure does not block agent actions.
- `audit_log`: written by Postgres trigger with `SET LOCAL app.user_id/medium/is_agent`.

---

## 11. Supabase Keepalive

GitHub Actions Cron runs every 2 days to prevent free-tier auto-pause.
Do not remove or disable this workflow.

---

## 12. Test Client Convention

Test clients: names starting with `XXX_` — excluded from reports, alerts, and statistics.

---

*Last updated: December 2026*
