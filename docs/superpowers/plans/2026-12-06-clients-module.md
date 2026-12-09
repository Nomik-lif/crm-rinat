# Clients Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rinat can find, add, view, edit, archive and restore clients, in Hebrew, on laptop and phone.

**Architecture:** Server Components read through the logged-in user's Supabase client; Server Actions write. All rules (validation, search, duplicates, consent dates) are pure functions in `src/lib/clients/`, tested with Vitest. Search filters in TypeScript, so typed text never reaches a query string.

**Tech Stack:** Next.js 14.2 App Router, Supabase (`@supabase/ssr`), Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-06-clients-module-design.md`

## Global Constraints

- Branch `feature/clients` from `origin/develop`; pull request into `develop`. Never touch `main` or the production project `qzyyofvgxiliuonutrao`.
- Dev Supabase project: `ggtdotmxseqoptnvwfpk`. Schema changes only through `supabase/migrations/*.sql`.
- No physical deletion. No service-role key in this module. Every client query filters `deleted_at IS NULL` unless archived clients were asked for.
- TypeScript strict, no `any`. UI text Hebrew and RTL; code and comments English.
- Later-phase features (spec: Placeholders) render through `src/components/admin/ComingSoon.tsx`: greyed out, disabled, not focusable-to-edit, tooltip `בקרוב...` plus a visible `בקרוב` label. `referral_source` is never written by the form.
- Edge runtime (already set in `src/app/(admin)/layout.tsx`); no Node-only APIs.
- Timestamps displayed in `Asia/Jerusalem`.
- Modal before archive and restore; toast after success; skeleton loader on the list.
- Commit messages end with the session's attribution line.
- The user's dev server shares `.next` with `npm run build`: tell them to restart it after a build.

## Review Focus

1. The same phone typed differently (`050-123 4567`, `0501234567`, `+972501234567`) must match in search and duplicate check. (Task 3)
2. Birthday: `3/5` is saved as `03/05`; `29/02` is valid without a year, invalid with a non-leap year; `31/04` is rejected. (Task 2)
3. Editing another field must not change the recorded consent date. (Task 2)
4. Double-tapping Save on a slow phone must not create two clients: the button is disabled while pending. (Task 5)
5. A malformed or unknown client id in the address shows "not found", not a crash. (Task 4)

## File Structure

| File | Responsibility |
|---|---|
| `supabase/migrations/20261206000001_clients_module.sql` | Missing columns and client number |
| `src/lib/clients/validation.ts` | Form input to database values; consent dates |
| `src/lib/clients/search.ts` | Phone normalizing, filtering, similar-client detection |
| `src/lib/clients/queries.ts` | Reads |
| `src/lib/actions/clients.ts` | Create, update, archive, restore, duplicate lookup |
| `src/app/(admin)/admin/clients/` | `page.tsx`, `loading.tsx`, `new/page.tsx`, `[id]/page.tsx`, `[id]/edit/page.tsx` |
| `src/components/clients/` | `ClientList.tsx`, `ClientForm.tsx`, `ConfirmArchiveButtons.tsx` |
| `src/components/admin/` | `AdminSidebar.tsx` (folds on phones), `Toast.tsx`, `ComingSoon.tsx` |

---

### Task 1: Database ready

**Files:** Create the migration above. Replace `src/types/database.ts`.

**Produces:** columns `client_number: number`, `allow_marketing: boolean`, `marketing_consent_at`, `marketing_revoked_at: string | null`; two `owner` rows in `public.users`.

- [ ] **Step 1:** `git fetch && git switch -c feature/clients origin/develop` (carry over the untracked spec and plan), then commit those two documents.
- [ ] **Step 2:** Write the migration:

```sql
ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS allow_marketing      BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS marketing_consent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS marketing_revoked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS client_number        INTEGER GENERATED ALWAYS AS IDENTITY;
ALTER TABLE clients ADD CONSTRAINT clients_client_number_key UNIQUE (client_number);
```

- [ ] **Step 3:** Confirm the CLI is linked to dev: `cat supabase/.temp/project-ref` must print `ggtdotmxseqoptnvwfpk`. Stop if not.
- [ ] **Step 4:** `supabase db push --dry-run` must list only the new migration, then `supabase db push`. If it needs a login or database password, ask the user to run it themselves.
- [ ] **Step 5:** Register staff on dev (data, not schema), then check `select count(*) from public.users where role='owner'` returns 2:

```sql
INSERT INTO public.users (id, role)
SELECT id, 'owner' FROM auth.users
ON CONFLICT (id) DO UPDATE SET role = 'owner';
```

First list `auth.users`; there must be exactly the two expected logins.

- [ ] **Step 6:** Regenerate types: `supabase gen types typescript --project-id ggtdotmxseqoptnvwfpk > src/types/database.ts` (UTF-8). `npx tsc --noEmit` passes.
- [ ] **Step 7:** Commit `feat(db): add client number and marketing consent columns`.

### Task 2: Validation and consent rules

**Files:** Create `src/lib/clients/validation.ts`, `validation.test.ts`. Modify `package.json` (add `vitest`, script `"test": "vitest run"`); add `vitest.config.ts` with the `@` alias.

**Produces:**
- `type ClientFormValues = Record<'first_name'|'last_name'|'gender'|'phone'|'email'|'birth_daymonth'|'birth_year'|'address'|'notes'|'special_price', string> & { allow_marketing: boolean; is_active: boolean }`
- `parseClientForm(v: ClientFormValues): { ok: true; data: ClientData } | { ok: false; errors: Partial<Record<keyof ClientFormValues, string>> }` where `ClientData` is the matching database columns, empty strings as `null`.
- `consentDates(previous: boolean, next: boolean, now: Date): { marketing_consent_at?: string; marketing_revoked_at?: string | null }`

- [ ] **Step 1:** Write failing tests:
  - `requires first and last name`: spaces only gives errors on both.
  - `pads birthday`: `'3/5'` → `'03/05'`.
  - `leap day`: `'29/02'` ok with no year and with `2000`; error with `2001`.
  - `rejects impossible date`: `'31/04'`, `'00/01'`, `'12/13'` give errors.
  - `birth year range`: `'1899'` and a future year give errors.
  - `price`: `'250'` → `250`; `'0'` → `0`; `'2.5'` and `'-1'` give errors.
  - `email`: empty → `null`; `'abc'` gives an error.
  - `consent`: false→true returns `{marketing_consent_at: now, marketing_revoked_at: null}`; true→false returns `{marketing_revoked_at: now}`; true→true and false→false return `{}`.
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3:** Implement. Error messages in friendly Hebrew.
- [ ] **Step 4:** `npm test` passes.
- [ ] **Step 5:** Commit `feat(clients): add form validation`.

### Task 3: Search and duplicate detection

**Files:** Create `src/lib/clients/search.ts`, `search.test.ts`.

**Produces:**
- `type ClientSummary = { id; client_number; first_name; last_name; phone: string|null; is_active; deleted_at: string|null }`
- `normalizePhone(p: string | null): string` — digits only, leading `972` becomes `0`.
- `filterClients(all: ClientSummary[], opts: { q: string; includeInactive: boolean; includeArchived: boolean }): ClientSummary[]` — sorted by first then last name with `localeCompare(…, 'he')`.
- `findSimilar(all, input: { first_name; last_name; phone }): ClientSummary[]` — equal normalized phone (non-empty), or full-name bigram Dice similarity ≥ 0.7; both name orders; max 5.

- [ ] **Step 1:** Write failing tests:
  - default hides inactive and archived; each flag adds its group; an archived inactive client appears with `includeArchived` alone.
  - `q` matches first name, last name, full name, client number exactly, and partial phone.
  - `050-123 4567`, `0501234567`, `+972501234567` all match each other.
  - `q` of `%,()` returns `[]` without throwing.
  - `findSimilar`: `דנה לוי` matches `דנה לוי` and `לוי דנה`; two empty phones do not match; archived clients are included.
- [ ] **Step 2:** `npm test` fails.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test` passes.
- [ ] **Step 5:** Commit `feat(clients): add search and duplicate detection`.

### Task 4: List and card (read), phone menu

**Files:** Create `queries.ts`, `clients/page.tsx`, `loading.tsx`, `[id]/page.tsx`, `ClientList.tsx`. Modify `AdminSidebar.tsx`, `admin/layout.tsx`.

**Consumes:** Task 3.
**Produces:** `listClients(): Promise<ClientSummary[]>` (reads in pages of 1000 until exhausted, all states); `getClient(id: string): Promise<ClientRow | null>` (null for malformed or unknown id). Both throw on database errors.

- [ ] **Step 1:** `queries.ts`. `listClients` is the one read that includes archived rows; `filterClients` hides them by default.
- [ ] **Step 2:** `ClientList` (client component): search box, checkboxes `כולל לא פעילים` and `כולל ארכיון` (unticked, state not stored in the address), labels `לא פעילה` / `בארכיון`, `חסר טלפון` mark, `לקוחה חדשה` button, empty state. Use `פעיל/ה` wording only if the client's gender is not female.
- [ ] **Step 3:** Card page: all fields, client number, consent state and date, `notFound()` on null. Active-record card has edit and archive buttons (wired in Tasks 5 and 6).
- [ ] **Step 4:** Below `md`, the side menu is hidden behind a `תפריט` button and closes after navigating.
- [ ] **Step 5:** `npx tsc --noEmit` and `npm test` pass. `/admin/clients` shows the empty state; `/admin/clients/abc` shows not found.
- [ ] **Step 6:** Commit `feat(clients): add client list and card`.

### Task 5: Add and edit

**Files:** Create `src/lib/actions/clients.ts`, `ClientForm.tsx`, `Toast.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`.

**Consumes:** Tasks 2, 3, 4.
**Produces:**
- `createClientRecord(values: ClientFormValues): Promise<ActionResult>`
- `updateClientRecord(id: string, values: ClientFormValues): Promise<ActionResult>`
- `findSimilarClients(input): Promise<ClientSummary[]>`
- `type ActionResult = { ok: true; id: string } | { ok: false; message: string; errors?: Record<string, string> }`
- Toast shown from `?toast=created|updated|archived|restored`, then removed from the address.

- [ ] **Step 1:** Actions: validate with `parseClientForm`, apply `consentDates`, verify the user is logged in, `revalidatePath('/admin/clients')`. Update filters `deleted_at IS NULL` and fails with a Hebrew message if no row changed.
- [ ] **Step 2:** Form: controlled inputs (values survive errors); `פעילה` checkbox on edit only; Save disabled while pending; on `new`, duplicate suggestions after name or phone loses focus, with links, never blocking.
- [ ] **Step 3:** Edit page redirects archived clients to the card.
- [ ] **Step 4:** `npx tsc --noEmit` and `npm test` pass. By hand: add `XXX_` client, see toast and number, edit, tick then untick consent, mark inactive, check both list checkboxes.
- [ ] **Step 5:** Commit `feat(clients): add create and edit`.

### Task 6: Archive, restore, ship

**Files:** Modify `src/lib/actions/clients.ts`, `[id]/page.tsx`. Create `ConfirmArchiveButtons.tsx`.

**Produces:** `archiveClient(id: string, reason: string): Promise<ActionResult>`, `restoreClient(id: string): Promise<ActionResult>`.

- [ ] **Step 1:** `archiveClient` sets `deleted_at`, `deleted_by` (current user), `deletion_reason` (empty → null) where `deleted_at IS NULL`. `restoreClient` clears all three where `deleted_at IS NOT NULL`; `is_active` is untouched.
- [ ] **Step 2:** Modals with optional reason on archive. An archived card shows only `שחזור` (no edit, no archive).
- [ ] **Step 3:** By hand: archive, confirm hidden, find with `כולל ארכיון`, restore, confirm previous active state.
- [ ] **Step 4:** `npm test`, `npx tsc --noEmit`, `npm run build` pass; phone-width check at 375px.
- [ ] **Step 5:** Commit `feat(clients): add archive and restore`, push, open the pull request into `develop`, and give the user the dev-site walk-through.
