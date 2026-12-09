# PRD — CRM for Rinat's Clinic v0.2
**Project: CRM-4-Rinat | December 2026**  
**Author:** Noam Lifshitz  
**Status: ✅ Approved for development — MVP only**

> Full canonical PRD with all details: `claude/PRD-v0.2.md` in the Claude project (CRM-4-Rinat).
> This file is a copy for GitHub rendering and Claude Code reference.

---

## 1. Executive Summary

Rinat runs a small private clinic in Binyamina offering shiatsu and massage treatments, for women only.  
Services: shiatsu, Swedish massage, hot stone massage, cupping, pregnancy massage.  
Currently managed manually — scheduling, vouchers, income tracking, medical questionnaires. Goal: a custom system to replace generic tools.

**Project Goals:**
- Save Rinat at least 2 hours/week of admin time
- Eliminate errors in treatment records, vouchers, payments
- Accessible from anywhere: laptop + Android mobile
- Full Hebrew RTL interface
- Zero or minimal ongoing cost (free-tier services)
- Extensible platform for the future

---

## 2. User Personas

**A. Rinat — Business owner, primary user**
- Self-employed, no employees
- Works on laptop + Android phone
- Not a developer — needs simple, intuitive UI
- Access: Full Admin
- Main needs: voucher generation, treatment records, financial tracking, calendar

**B. Noam — Developer & system maintainer**
- Builds and maintains the system
- Super Admin access — including logs, deployments, DB, medical_questionnaires (MVP: full access)
- Receives alerts on errors and technical events

**C. Clinic client — public website user**
- Browses mainly from phone
- Looks for service info, prices, directions
- Fills contact form / medical questionnaire
- Does not log into the management system

**D. Additional Admin — Roadmap only, not MVP**
- Option to give limited access to another person

---

## 3. System Architecture

**Single Next.js 14 App Router app with Route Groups:**
1. `(public)/` — client website, no registration (MVP: static pages only)
2. `(admin)/admin/` — management system, protected by Supabase Auth

**Stack:** Next.js 14 + Tailwind CSS + Supabase (PostgreSQL + Auth + Storage + Edge Functions) + Cloudflare Pages

---

## 4. MVP Scope

### ✅ BUILD in MVP
- Client management (CRM) — full client card, search, CRUD
- Treatment management — entry form, history, inline warnings
- Vouchers — **manual entry only** (no PDF generation from CRM in MVP)
- Dashboard — KPIs + 4 alerts (expired vouchers, birthdays, missing questionnaire, incomplete card)
- Query Chatbot — minimal: 4 pre-defined read-only query types
- Basic reports: income by month, treatments by type, active vouchers
- Public website — basic static pages (about, services, contact)

### 🔲 DB ONLY in MVP (no UI)
`packages`, `package_sessions`, `appointments`, `medical_questionnaires`, `questionnaire_tokens`, `clinic_settings`, `receipts`, `audit_log`, `agent_conversations`

### ❌ NOT in MVP
- Automated voucher PDF generation (v1.1)
- Digital medical questionnaire UI (v1.1)
- Online appointment booking (v1.1)
- Action agents / write agents (v1.1)
- WhatsApp / Instinct bridge (v2.1)

---

## 5. Key Database Tables

All tables use soft delete: `deleted_at TIMESTAMPTZ`, `deleted_by UUID`, `deletion_reason TEXT`.  
All reads filter: `WHERE deleted_at IS NULL`.

### clients
`id, first_name, last_name, phone, phone_secondary, email, birthdate, address, referral_source, notes_private, profile_photo_url, allow_marketing, marketing_joined_at, marketing_removed_at, google_contact_id, is_active, gender, related_client_ids, medical_questionnaire_id, created_at, updated_at, archived, deleted_at, deleted_by, deletion_reason`

### treatments
`id, client_id, payer_name, payer_phone, treatment_type_id, treatment_date, duration_minutes, price, payment_method (TEXT: cash/credit/bit/paybox/transfer/voucher/package), payment_status, voucher_id, notes_therapist, is_locked (financial lock only), appointment_id, external_doc_id, doc_type, vat_amount, vat_rate, created_at, updated_at, deleted_at, deleted_by, deletion_reason`

### vouchers
One row per voucher ID, with immutable revisions in `voucher_versions`. Implemented design: `docs/superpowers/specs/2026-12-06-vouchers-design.md`.
`vouchers`: `id, voucher_number (canonical N.<digits>, unique; CRM numbers start at N.401), status (new/used/cancelled/duplicate), duplicate_of, date_ordered, is_compensation, used_at, treatment_id, redeemed_client_id, source (crm/legacy_import/legacy_sync), legacy_ref, last_synced_at, created_by, created_at, updated_at, deleted_at, deleted_by, deletion_reason`. "Outdated" is not stored: it is a new voucher whose expiry date has passed (Asia/Jerusalem).
`voucher_versions`: `id, voucher_id, version, receiver_name, receiver_client_id, payer_name, payer_client_id, voucher_type (free text), treatment_type_id, amount, expiry_date, content, notes, pdf_url, jpg_url, legacy_ref, created_at, created_by`. Receiver and payer may be any person, not only a client.
Redemption runs through `claim_voucher()` (locked, only a `new` voucher); archiving a treatment never changes a used voucher.

### medical_questionnaires
`id, client_id (UNIQUE), filled_by, pregnancy, pregnancy_recorded_at, estimated_due_date, medical_conditions (TEXT[]), medications, allergies, surgeries, pain_areas, previous_treatments, consent_signed, consent_signed_at, signature_image_url, notes, created_at, updated_at`

### questionnaire_tokens
`id, client_id, token (UUID), expires_at, used_at, created_at`  
Partial index: `WHERE used_at IS NULL`

### audit_log
`id, user_id, action (INSERT/UPDATE/DELETE), table_name, record_id, data_before (JSONB), data_after (JSONB), medium (admin_ui/app_text/agent/system), is_agent, description, created_at`  
Written by Postgres trigger with `SET LOCAL app.user_id/medium/is_agent`.

### clinic_settings (single row)
`id, business_name, business_id, tax_status (osek_patur/osek_murshe), vat_rate, invoice_provider, phone, address, updated_at`

---

## 6. Core Flows

### Flow A: Manual Voucher Entry in CRM (MVP)
1. Noam/Rinat opens "New Voucher" in admin
2. Fills: voucher number, orderer name, patient name, treatment type, amount, expiry date, notes
3. System saves to `vouchers` table — no PDF, no email from CRM
4. Existing external process (Google Sheets → Apps Script → Slides → Gmail) continues

### Flow D: Manual Appointment Booking (MVP)
1. Client contacts Rinat by phone/WhatsApp/email
2. Rinat opens "Add Appointment" → fills client, date, time, type, notes
3. System validates no overlap, client exists
4. If new client → prompt to create card
5. Save to `appointments` table

### Flow F: Treatment Documentation & Payment (MVP)
1. Rinat opens client card → "New Treatment"
2. Fills: type, date, duration, price, payment method
3. Warnings (not blocking): price deviation >15%, date >24h in past/future
4. If payment = Voucher → Flow G
5. Add therapist notes → Save

### Flow G: Voucher Redemption (MVP)
1. Rinat selects "Voucher" as payment in treatment form
2. System shows a searchable picker of all vouchers (receiver, payer or number); vouchers that are not `new` are greyed out
3. Select → system shows expiry, type, amount
4. Warnings if expired (not blocking)
5. Save → the treatment is saved first, then `claim_voucher()` marks the voucher used; if the claim fails (someone else used it first) the treatment stays saved and a notice is shown

### Flow H: AI Chatbot Query — Minimal MVP
1. Rinat selects one of 4 supported query types
2. Agent runs against pre-defined Views only (read-only)
3. Returns answer in Hebrew
4. Saved to `agent_conversations`

---

## 7. Security & Access

- RLS on every table
- HTTPS only
- Secrets in `.env.local` / Cloudflare Env Vars / Supabase Vault — never in code
- `SUPABASE_SERVICE_ROLE_KEY` — server-side only, never `NEXT_PUBLIC_`
- Soft delete only — no physical deletion of client records
- Schema migrations via CLI only (`supabase/migrations/*.sql`)
- Noam: full access including `medical_questionnaires` in MVP
- Supabase keepalive: GitHub Actions Cron every 2 days

---

## 8. Hosting & Environments

| | Production | Development |
|---|---|---|
| URL | `rinat.lifshits.cc` | `dev.rinat.lifshits.cc` |
| Supabase | `qzyyofvgxiliuonutrao` | `ggtdotmxseqoptnvwfpk` |
| Deploy from | `main` branch | `develop` branch |

**Cloudflare Pages** — `@cloudflare/next-on-pages` adapter. Do NOT migrate to vinext.

---

## 9. Roadmap

| Phase | Content |
|---|---|
| **MVP (v1.0)** | Auth, clients, treatments, manual vouchers, 4 alerts, minimal chatbot, static website |
| v1.1 | Digital questionnaire, automated vouchers (Google Slides API), full chatbot, financial management, reports, print a client card, referral source and linked clients, Excel export of filtered results, deep search, Waze link on the client card, exact age on the client card, clearer birthday label on the client form |
| v1.2 | Calendar + Google Calendar sync, reminders, SMS |
| v2.0 | Self-booking, packages UI, questionnaire OCR |
| v2.1 | Instinct + WhatsApp bridge, voice input |

**Client search:** sort by first name (default), last name or last treatment (built); later, if possible, by last update.

### Roadmap backlog
Items collected during the clients and treatments work. Bugs, gaps and checks are tracked in `docs/TODO.md`.

**Remaining MVP (v1.0)**
- Treatments search page and treatment card (designed: `docs/superpowers/specs/2026-12-06-treatments-search-and-card-design.md`).
- Vouchers: manual entry, and redemption from the treatment form (flow G).
- Dashboard: KPIs and four alerts.
- Basic reports: income by month, treatments by type, active vouchers.
- Query chatbot: four fixed queries on views.
- Public website (built 2026-12-08): one page with shortcuts, treatments, about, location, gift voucher and contact; the admin login button is in its header. The email address is shown only after a tap, against harvesting bots.
- Exclude `XXX_` test clients from reports, alerts and statistics.

**Next versions**
- **Share a voucher:** the voucher card gets share buttons (email and WhatsApp) that send the voucher PDF or image. The MVP shows greyed-out placeholders only.
- **Next expected visit (forecast):** show the forecast date on the client card (grey placeholder in the MVP). Rule: at least 3 visits; last visit + median of the up to 6 most recent gaps; the dashboard reminds when a client is later than 7 days or 10% of the median gap (the larger).
- **Waze link on the client card (v1.1):** a Waze icon next to the address (כתובת), linking to `https://waze.com/ul?q=` followed by the address, with each space replaced by `+` (other special characters URL-encoded). The icon is disabled when the address is empty. Icon reference: https://waze.en.uptodown.com/android (check Waze's own brand guidelines before copying an image).
- **Exact age on the client card (v1.1):** when both the birth year and the birthday (day/month) are known, show the exact age (today minus the birth date) with one decimal place, for example 40.3. With only the birth year, keep the approximate age as today (current year minus birth year, shown with `~`).
- **Birthday label on the client form (v1.1):** change "יום הולדת (יום/חודש)" to "יום הולדת (חודש/יום, למשל: 31/2)". Before building, confirm the example: 31/2 (31 February) is not a real date; 31/1 or 28/2 would be.
- **Print a client card (v1.1):** a print button on the client card with a clean printable layout. The MVP shows a greyed-out placeholder only.
- **Long notes, expanded view:** see the MVP item in `docs/TODO.md` (client card, treatment card and summary).
- **Purge old treatments:** treatments older than 8 years (target) are removed or anonymized. Needs a policy first: what is deleted, whether a backup is kept, and how this fits the rule that client data is never physically deleted (PRD open issue 1).
- **Archiving a client also offers to archive their treatments:** when a client is archived, the confirmation window asks whether to archive her treatments too, and restoring the client offers to restore them.
- **Login by email or username:** the login page accepts either. Supabase Auth only knows email, so this needs a username on each staff row and a server-side lookup that turns the username into the email before signing in, without revealing whether a username exists.
- Client placeholders (v1.1): referral source, linked clients.
- Client profile pictures: built 2026-12-08 (`docs/superpowers/specs/2026-12-08-profile-pictures-design.md`).
- **Period selector on the reports page charts (post-MVP):** for "treatments this month by type", "income in the last 6 months", "payment methods this month", "busiest days" and "busiest hours", a selector next to the title: W (this week, Sunday to Saturday), M (this month), Y (this calendar year), 90, 180 and 365 (the last that many days). Titles then follow the chosen period.
- **Excel export choice (v1.1):** each export button asks whether to export everything or only what the current search and filters show.
- **Deep search (v1.1):** one search across all clinic objects and all their fields, with optional filters by object, by created or updated date or period (today, yesterday, 7d, 30d, 90d, 180d, 1y), and exact, partial or fuzzy matching.
- **Lazy loading (performance):** screens show their main content first and load secondary parts (control panel charts, related voucher lists, long histories) afterwards. Background: Cloudflare error 1102, the processing-time limit; the control panel, client card and voucher card are the heaviest pages.
- **Data caching in the browser (performance):** the browser keeps loaded data in memory (never saved on the device) and draws the screens itself. Change counters per object type (clients, treatments, vouchers, treatment types), raised by database triggers on every change, tell it when to reload, so several devices and users stay in sync. Needs its own design, including a check at save time so one edit does not silently overwrite another.
- Client list: sort by last update (sorting by last treatment is built).
- **Import legacy treatments from 2025 and earlier** (no version set).
- Audit trail on clients, vouchers and the other main tables (only treatments have it on dev).

---

## 10. Open Issues

1. Data purging policy for soft-deleted records
2. Medical questionnaire token bulk-send flow
3. AI Agent guardrails — allowed Views, row limits, PII masking
4. Prod vs Dev parity checklist
5. Test suite & sanity records convention
6. Break Glass procedure for Noam's access to medical_questionnaires (Roadmap)
7. Invoice numbering reset when switching to osek murshe

---

*PRD v0.2 — December 2026*
