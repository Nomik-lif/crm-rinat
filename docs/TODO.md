# Open gaps, issues and to-do items

Last updated: 2026-12-06, with the treatments module (pull request 5).
"Dev" is Supabase project `ggtdotmxseqoptnvwfpk`. Production was not inspected; what is said about it comes from earlier notes.

## 1. Before production gets these features
- [ ] Apply the clients migration (`20261206000001`) and the treatments migration (`20261206000002`).
- [ ] Apply the second phone migration (`20261208000002`) and the later ones before it, before the code reaches production.
- [ ] Register staff in `public.users` with role `owner`.
- [ ] Check whether production has treatment rows with Hebrew payment values; convert them first, or the new constraint fails.
- [ ] Compare the production schema with the migration files (dev had drifted).

## 2. Treatments module: finish checking
- [ ] Merge pull request 5 into `develop`, then check the screens on `dev.rinat.lifshits.cc` (Cloudflare was not tested; the pull request had no CI checks).
- [ ] Not walked through: an archived client's card (history read-only, no new treatment).
- [ ] Not walked through: saving a form left open after the client or type was archived or switched off elsewhere.
- [ ] Check date and time entry on an Android phone.
- [x] Treatments search page (`/admin/treatments`) and treatment card are built (live search, filters, client picker for a new treatment). Not yet checked: `npm run build`, the Cloudflare deploy, and the card of an archived client's treatment.
- [ ] Wrong treatment id on the card shows the generic "הלקוחה לא נמצאה" page; a treatment-specific message would be clearer.
- [ ] Card placeholders (חבילת טיפולים, תשלום וקבלה) wait for the packages and receipts phases. The voucher link on the treatment card is built.
- [ ] Dev test data left: one treatment on client #2 `XXX_בדיקה`, and a switched-off type `XXX_בדיקה`.

## 2b. Vouchers module (branch `feature/vouchers`)
- [x] Built: list with live search and filters, new voucher, voucher card with versions, status actions (cancel, reopen, duplicate, archive, restore), redemption in the treatment form, vouchers on the client card, legacy import script (`scripts/import-vouchers.ts`).
- [ ] Production: apply migration `20261207000001`, then run the import with `--apply --env prod` (needs `.env.production.local`). Dev already holds the imported sheet data.
- [x] Import questions answered and applied on dev (N.241 and N.326 are not duplicates: N.326 is cancelled; N.238 and N.318 are two different vouchers sharing one printed ID; N.314 amount 0; N.326 amount 280; partial dates use the 1st). Decisions live in `.local/vouchers-decisions.json` (git-ignored): copy it with the export files when importing to production.
- [ ] Two different vouchers (N.238 and N.318) share the same printed ID; Rinat tells them apart by receiver.
- [ ] Sync with the Google Sheet, phases 2 and 3 (the `legacy_sync` source and `last_synced_at` column are ready).
- [ ] Dashboard alert for expiring vouchers (7 and 30 days).
- [ ] Match a voucher's free-text type to a treatment type (the redemption warning for a mismatch).
- [ ] Voucher reports (income, active vouchers count).
- [ ] Dev test vouchers N.330 and N.401 and the `XXX_` treatments can be deleted.

## 2c. MVP items to build
- [ ] Long notes on the client card and the treatment card (and the treatment summary): add an expanded view, either a popup dialog or a full-screen mode with maximize, minimize and restore arrows, so very long text is comfortable to read.
- [ ] Dashboard (לוח בקרה): first version with highlights, alerts with links, quick actions and simple analytics; fine-tune after review.

- [ ] Dashboard round 2 built on `feature/dashboard-tweaks`: review each new gadget and decide what to keep or remove.
- [ ] Roadmap: show the forecast "next expected visit" on the client card (grey placeholder is there). Rule, already used for the dashboard reminder "clients late for their next visit": needs at least 3 visits; expected date = last visit + median of the (up to 6 most recent) gaps between visits; alert when today is later than the expected date by more than 7 days or 10% of the median gap, whichever is larger. Clients unseen for over 18 months are ignored. Median chosen over mean because one long break would distort a mean; no machine learning needed.
- [ ] Roadmap (placeholders on the dashboard): today's appointments (needs the calendar) and receipts/invoices to issue (finance version).
- [ ] Roadmap (greyed-out placeholders already on screen): share buttons on the voucher card (email, WhatsApp) and a print button on the client card. Full functionality in a later version; details in `docs/PRD.md` section 9.

- [ ] Imported vouchers hold names only (no client links in the database). Cards match them by full name at display time; consider saving the links.
- [ ] Chatbot: first version built. Try it on DEV with real phrasing; add missed questions to `src/lib/chat/hebrew-cases.json`. Later: answers use the feminine form for every client; no appointments, packages or receipts questions until those exist.

## 2d. Receipt log import, 2026 (ignored for the MVP; pick up when asked)
- [ ] Three log rows and three used vouchers have no identified client. The names are in `.local/import-gaps.md` (git-ignored).
- [ ] Money from voucher sales is not part of the income figures (only treatments are counted).
- [ ] Before production: run `scripts/import-receipts.ts --env prod` after the client and voucher imports (copy `.local/` decision files; only when asked).
- [ ] The database column `clients.is_active` is no longer used; drop it in a later clean-up.

## 3. Treatments module: known issues (all minor)
- [ ] Archiving a treatment fails for a staff user with role `admin` (only owners can read archived rows). No such user exists today.
- [ ] If the connection drops right after a save, pressing Save again can create a duplicate.
- [ ] The archive button stays clickable for a moment after success; a second try shows a general error.
- [ ] The new-treatment page may show a time up to 30 seconds old, or a type just switched off (the server still refuses it).
- [ ] An old treatment shows a price warning after its type's price changes.
- [ ] A locked treatment could show a price warning for a price that cannot be changed (nothing locks treatments yet).
- [ ] A treatment address under the wrong client says "client not found" rather than "treatment not found".
- [ ] The database lets an owner edit any field of an archived treatment if the app is bypassed.
- [ ] `is_locked` is enforced by the app only, not by the database.
- [ ] Dates formatted in the browser may differ slightly from the server's on first load.
- [ ] A malformed direct call to a save action causes a server error instead of a clean refusal.

## 4. Database drift and schema gaps
- [x] Dev `vouchers` drift fixed: the vouchers module migration (`20261207000001`) rebuilds `vouchers` and adds `voucher_versions`, with audit triggers on both.
- [ ] Dev has no audit triggers except on `treatments`. Clients, vouchers, packages, receipts and others are not logged.
- [ ] `receipts` payment values in the migration files are still Hebrew; align with the English values.
- [ ] Other tables (receipts, packages, appointments and more) were not compared with the migration files.
- [ ] A fresh database built from the files still has the other drift fixes to verify; the migrations were never replayed from zero.

## 5. Documentation that disagrees with the code
- [ ] `claude/schema-draft.md` lists Hebrew payment values; the app now stores English and includes `paybox`.
- [ ] `CLAUDE.md` and the PRD say `medical_questionnaires`; the table is `medical_questionnaire`, with different columns from the PRD.
- [ ] The PRD lists treatment, voucher and client fields (for example `payment_status`) that do not exist.
- [ ] `CLAUDE.md` names `@cloudflare/next-on-pages` (and calls it OpenNext, a different adapter). It is not in `package.json`; confirm the Cloudflare build command.
- [ ] The security migration's comment describes Noam as `admin`; both accounts are `owner`.

## 6. Roadmap items
- [ ] Import legacy treatments from 2025 and earlier (added 2026-12-09; source files and version not set).
Planned features moved to the roadmap backlog in `docs/PRD.md` (section 9): remaining MVP scope, purging old treatments (target 8 years), offering to archive a client's treatments together with the client, login by email or username, and the older "later" items.

## 7. Open questions
- [ ] PRD section 10 (data purging policy, questionnaire tokens, agent guardrails, prod/dev parity, break-glass access, invoice numbering).
- [ ] Purge of treatments older than 8 years: what is deleted, and whether a backup is kept.

## 8. Housekeeping
- [ ] `npm audit` reports 13 vulnerabilities (3 critical, 4 high). Review before launch; do not run `--force` blindly.
- [ ] The main project folder holds untracked files (zip backups, old SQL copies, PRD exports). Decide what to keep.
- [ ] Remove the `.claude/worktrees/treatments` working copy after the merge.
