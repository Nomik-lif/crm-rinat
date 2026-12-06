# Vouchers Module: Design

Date: 2026-12-06. Status: approved by the user on 2026-12-06 (with the changes to calls 3, 5 and 6 in "My calls to check").

## Intent and why

Rinat and Noam track gift vouchers ("שוברים") in a Google Sheet plus a Google Form and Apps Script that produces the PDF/JPG. Manual mistakes in that setup (the same voucher recorded twice under two IDs, spelling variants of an ID, no reliable "already used" check) are one of the main reasons for building this CRM.

The CRM becomes the single record of every voucher, past and present, so that:

- a voucher can never be redeemed twice;
- expiring vouchers can be flagged (dashboard alert, later);
- a client can redeem an old (legacy) voucher in the treatment form;
- corrections after issue (typo in a name, a greeting change) are kept as versions of the same voucher ID instead of cancelling and re-issuing.

## Goals

1. A vouchers list (`/admin/vouchers`) with live search, a status filter, and a checkbox "כולל גרסאות קודמות" (off by default: only the latest version of each ID is shown).
2. A voucher form (new voucher, new version of an existing voucher) with soft warnings only.
3. A voucher card with the current version, the version history, redemption details and status actions.
4. Redeeming a voucher from the treatment form (payment method "voucher").
5. A one-time import of all legacy vouchers from the Google Sheet (active ones first, then used, expired and cancelled ones), with a dry-run report.
6. Data fields that let a later sync from the sheet run incrementally (see "Prepared for later phases").

## Non-goals (this project)

- Creating the PDF/JPG from the CRM (v1.1; the Google Form and script keep doing it).
- Automatic or button-triggered sync from the sheet (a later project; this one only prepares the fields).
- Emailing vouchers; packages; receipts.
- The dashboard alerts and reports that use vouchers (they are separate MVP items and will read this data).

## Anti-goals (a failure even if everything "works")

- A used, cancelled or duplicate voucher can be redeemed again.
- Saving a revision silently overwrites the earlier version's content.
- A client record is created automatically for a person who only received a voucher.
- Two vouchers end up with the same canonical ID.

## Decisions made with the user

- **Data model: Option B.** One row per voucher (ID, status, redemption) plus one row per version (content). Chosen over one-row-per-version (redemption could sit on the wrong version) and a "replaced by" pointer (harder to read and keep correct).
- **Numbering:** CRM-issued numbers start at `N.401` and simply keep counting (`N.499`, `N.500`, `N.501`, ...). The first digit is not a hard series boundary.
- **ID uniqueness:** a canonical ID is unique across new, past and imported vouchers; the pair (ID, version) is unique.
- **Versions:** a revision makes the earlier version deprecated; the list shows the latest version of each ID by default and a checkbox (default off) shows older ones. Older versions stay viewable.
- **Statuses:** New, Used, Cancelled, Duplicate, Outdated (shown in Hebrew: חדש, נוצל, בוטל, כפול, פג תוקף).
- **Voucher type** is free text. No error when it matches no treatment type, today or for old vouchers. A match to a treatment type is optional.
- **Receiver and payer** are free text (a person, a group, or a client-to-be), each optionally linked to an existing client. A receiver becomes a client only later, when they fill the medical form at redemption.
- **Greeting text:** kept as one long text for the whole voucher content. For imported vouchers the two sheet fields (dedication, greeting) are merged with a line break.
- **Soft validation:** warn, never block, for empty or invalid links, a missing ID, and similar slips (list below).
- **Legacy import:** include everything; skip the legacy duplicated rows; keep used ones so a used voucher is never reused. The sheet's "(עותק מבוטל)" rows are imported as older versions only if the user confirms they are revisions (see the dry run).
- **Phases:** (1) Google Form continues (N.3xx) and Rinat or Noam enter vouchers into the CRM by hand; (2) the sheet's Apps Script pushes to the CRM, or the CRM pulls it (automatically or with a "Sync Legacy" button), using a last-synced timestamp for incremental sync; (3) the CRM owns voucher creation (N.4xx). This project delivers phase 1 and the data fields phase 2 needs.

## Approaches considered

| Option | Trade-off | Result |
|---|---|---|
| A. One table, one row per version | Closest to Excel. Redemption has to live on one version row, so it can end up on an old one. | Not chosen |
| **B. Voucher row plus version rows** | Slightly more tables. "Used" lives in one place; versions are plain history. | **Chosen** |
| C. One table with "replaced by" pointer | Flexible, hardest to read and keep correct. | Not chosen |

## What the sheet looks like (facts the design rests on)

- Three ID generations: `n101`–`N166` (2016–2024), `N201`–`N241` (2024–2026, typed by hand, no dot) and `N.300`–`N.329` (form, Dec 2025 on). Spelling varies, so IDs are normalised to `N.<digits>`.
- The manual tab has: ID, receiver, payer, order date, expiry, paid flag (V/X/blank), used flag, used date, amount, a computed validity text ("נוצל", "!פג תוקף", "!לא שולם/בוטל", "כן"), notes (sometimes an invoice number, "פיצוי", or "70 דקות").
- The form tab has: ID, used status (חדש, נוצל, בוטל, "(עותק מבוטל)"), used date, order date, receiver, dedication, payer, greeting, voucher description text, amount, note, expiry, pdf and image links, last-updated.
- Known overlaps: the note on N241 says it was also issued as N.326; N238's note says it was written on voucher N.318 by mistake. N.303 has seven rows (one used, six "(עותק מבוטל)"); N.326 has five, all cancelled.
- Dates are `d/m/yyyy`, sometimes with a `?` or only month and year.
- Some rows are blank placeholders (N242–N245).

## Data model

All changes are SQL migrations (`supabase/migrations`), applied to dev first. The existing `vouchers` table has a different shape and has drifted on dev (missing `voucher_number`, `treatment_type_id`, `redeemed_by`, `scheduled_send`). The builder first checks the row counts of `vouchers` on dev and on production (read-only); if empty, the table is reshaped; if not, the data is migrated.

### `vouchers` (one row per voucher ID)

- `id`, `voucher_number` (canonical `N.<digits>`, unique), `status` (`new`, `used`, `cancelled`, `duplicate`), `duplicate_of` (nullable reference to the voucher we keep), `date_ordered`, `is_compensation` (kept from the current table; legacy notes use "פיצוי").
- Redemption: `used_at`, `treatment_id` (existing link), `redeemed_client_id`.
- Sync preparation: `source` (`crm`, `legacy_import`, `legacy_sync`), `legacy_ref` (tab and row identity in the sheet), `last_synced_at`.
- `created_at`, `updated_at`, `created_by`, soft delete (`deleted_at`, `deleted_by`, `deletion_reason`).
- "Outdated" is not stored: a `new` voucher whose current expiry date has passed is shown as פג תוקף. No daily job.

### `voucher_versions` (one row per version)

- `id`, `voucher_id`, `version` (1, 2, ...; unique together with `voucher_id`).
- `receiver_name`, `receiver_client_id` (optional), `payer_name`, `payer_client_id` (optional).
- `voucher_type` (free text), `treatment_type_id` (optional hint), `amount`, `expiry_date`.
- `content` (long text: dedication and greeting), `notes`, `pdf_url`, `jpg_url`.
- `legacy_ref` (the sheet row this version came from), `created_at`, `created_by`.
- Versions are never edited in place or deleted; a change creates the next version.

The current version is the highest `version` of a voucher. Row-level security and the audit trigger follow the pattern used for treatments (owners only for archived rows; the trigger logs changes with the signed-in user).

### Number assignment

New CRM vouchers get the next number: the highest CRM-issued number plus one, starting at 401, assigned inside the database when saving so two simultaneous saves cannot take the same number. The form pre-fills it and the user may type another (for example a legacy ID such as `N.330` in phase 1). Typed IDs are normalised (`n101`, `N161`, `N 300`, `n.300` become `N.xxx`).

## Screens and behaviour

- **List** (`/admin/vouchers`, menu item "שוברים", replacing the coming-soon entry): live search in the browser (number, receiver, payer, type text, notes), status filter, "כולל גרסאות קודמות" (off), "כולל ארכיון", count line, show-more, button "שובר חדש". Same patterns as the treatments list.
- **Form:** all fields above; ID pre-filled; receiver and payer each have a name box and an optional client picker. Entering an ID that already exists offers "add a new version to N.xxx" instead of failing.
- **Card:** current version, version history (older versions open read-only), status and redemption details with a link to the treatment, buttons: "גרסה חדשה" (a form pre-filled from the current version), "ביטול שובר", "סימון ככפול" (choose the voucher we keep), archive/restore with confirmation. Statuses never change by editing content.
- **Client card:** the "שוברים" placeholder lists vouchers where the client is receiver or payer.
- **Treatment form and card:** with payment "voucher", a search by number, receiver or payer name. Only `new` vouchers can be selected; used, cancelled and duplicate ones appear greyed out with their status (this is a deliberate exception to "validations are warnings": it protects against double use). An expired voucher can be chosen with a warning. On save, one database transaction marks the voucher used (`used_at` = treatment date, treatment, client) and links the treatment. The treating client is recorded as `redeemed_client_id` on the voucher (versions are never edited, so the receiver link on a version stays as entered). The client card lists a voucher when the client is the receiver, the payer, or the redeemer. The two steps (save the treatment, then mark the voucher used) are two database calls: the voucher is claimed in a locked update that only succeeds while it is `new`; if it fails, the treatment stays saved and the screen says the voucher was not marked used and why. No treatment is ever deleted to undo it. The treatment card's voucher placeholder shows the linked voucher. Archiving or restoring such a treatment never changes the voucher: once used, it stays used. If a voucher was marked used by mistake, the card has a confirmed action "החזרה לחדש" (logged in the audit trail).

### Soft warnings (never block saving)

Empty PDF or JPG link; a link that is not a valid http(s) URL; a missing or oddly formatted ID (not `N.<digits>`); an ID in no known series; missing amount; missing expiry date; expiry before the order date; empty receiver. The CRM does not check whether a link is reachable (Google Drive links need a sign-in and browsers block such checks).

## Legacy import

- A one-time script reads an export of the sheet (fetched with the Google Sheets connector and saved outside the repository; it contains personal names and is never committed) and prints a dry-run report: counts per status and tab, the ID normalisations, the duplicate pairs it found, the "(עותק מבוטל)" rows, and rows it could not parse. Nothing is written until the user approves the report.
- Status mapping: sheet "נוצל" becomes `used`; "!לא שולם/בוטל" and "בוטל" become `cancelled`; "כן", blank and "חדש" become `new` (expired ones show as פג תוקף from their date); "(עותק מבוטל)" see above. The "paid" flag and invoice numbers go into the notes.
- Duplicates (for example N241 and N.326) are imported once, the second marked `duplicate` pointing to the kept one, unless the user says to skip it.
- `source` is `legacy_import`, `legacy_ref` is the tab and row, `last_synced_at` is the import time. Re-running the import does not create duplicates.
- Dates `?/4/2021` and month-only dates are imported as best known (first of month) and flagged in the notes.
- Run on dev first; production only after the user approves and after production has the migration.

## Prepared for later phases

`source`, `legacy_ref` and `last_synced_at` on vouchers, and `legacy_ref` on versions, let a later sync match rows by their sheet identity and pick up only what changed since the last sync. The sync itself is a separate project.

## Constraints

Next.js 14 App Router, Supabase, Cloudflare Pages edge; no `revalidatePath` (use `router.refresh()`); soft delete only; Hebrew RTL UI, English code; typed search text never reaches a query; times shown in `Asia/Jerusalem`; schema changes only through migrations; no production changes without the user's go-ahead.

## Left to the builder

Exact column types and indexes; whether "current version" is a database view or a query; the transaction function for redemption; the import script's parsing details; skeleton loaders and toasts following existing patterns; the `ComingSoon` entries that stay.

## My calls to check

1. "Outdated" is derived from the expiry date, not stored.
2. Used, cancelled and duplicate vouchers cannot be selected for redemption (a hard stop, unlike other warnings).
3. (Changed by the user) Archiving a redeeming treatment does not touch the voucher; a manual, confirmed "החזרה לחדש" action exists for mistakes.
4. A content edit always creates a new version; no "fix without a new version".
5. No link reachability check; only "not empty" and "is a valid URL" checks (warnings).
6. Dates with a `?` or only month and year: the importer asks the user clarification questions during the import, and imports approximately and flagged only what stays unanswered.
7. (Approved for legacy vouchers) "Paid?" flags and invoice numbers from the sheet are kept in the notes, not in new columns.
