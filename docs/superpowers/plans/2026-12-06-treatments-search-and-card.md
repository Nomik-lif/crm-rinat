# Treatments Search Page and Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A live-search page of all treatments with filters and a new-treatment button, plus a read-only treatment card.

**Architecture:** One server read loads every treatment with its client and type; a pure function `filterTreatments` does search and filters in the browser (like `filterClients`). The card is a new Server Component page; existing archive and edit components are reused.

**Tech Stack:** Next.js 14.2 App Router, Supabase (`@supabase/ssr`), Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-06-treatments-search-and-card-design.md`

## Global Constraints

- Work on branch `feature/admin-entry-link` (already holds the home-page login button); it becomes one pull request into `develop`. No database changes in this plan.
- No `revalidatePath`; TypeScript strict, no `any`; UI Hebrew RTL, code and comments English; times in `Asia/Jerusalem`.
- Typed search text never reaches a database query.
- Later-phase features use `src/components/admin/ComingSoon.tsx`.
- Skeleton loader on the list; friendly Hebrew errors.
- Commit messages end with the session's attribution line. Run git commands as plain separate commands in this worktree.
- The user is not a developer. The dev server (`treatments-dev`, port 3001, from `.claude/launch.json`) is started with `preview_start`.

## Review Focus

1. The same phone typed as `050-123 4567`, `0501234567` or `+972501234567` finds the same treatments; fewer than 3 digits never matches phones. (Task 1)
2. A treatment exactly 30 days old and one exactly 90 days old fall in the ranges the spec states. (Task 1)
3. Characters such as `(`, `*`, `\` or only spaces in the search box neither crash nor match everything wrongly. (Task 1)
4. An archived treatment appears only with the archive box ticked; a live treatment of an archived client appears, labelled. (Task 1, Task 2)
5. The card of an archived client's treatment has no edit, archive or restore button; a wrong or malformed id shows "not found". (Task 4)

## File Structure

| File | Responsibility |
|---|---|
| `src/lib/treatments/list.ts` | Row type, filter type, `filterTreatments` |
| `src/lib/treatments/list.test.ts` | Its tests |
| `src/lib/treatments/queries.ts` | Add `listAllTreatments` |
| `src/components/treatments/TreatmentList.tsx` | Search box, filters, rows, show more |
| `src/components/treatments/ClientPicker.tsx` | Client search for a new treatment |
| `src/app/(admin)/admin/treatments/` | `page.tsx`, `loading.tsx`, `new/page.tsx` |
| `src/app/(admin)/admin/clients/[id]/treatments/[treatmentId]/page.tsx` | The card |
| Modified | `AdminSidebar.tsx`, `TreatmentHistory.tsx`, `.../edit/page.tsx`, `docs/TODO.md` |

---

### Task 1: Filtering function

**Files:** Create `src/lib/treatments/list.ts` and `list.test.ts`.

**Consumes:** `normalizePhone` from `@/lib/clients/search`.

**Produces:**

```ts
export type TreatmentListRow = {
  id: string; client_id: string; treatment_date: string; price: number | null
  payment_method: string | null; notes: string | null; deleted_at: string | null
  treatment_type_id: string | null; type_name: string | null
  client_first_name: string; client_last_name: string; client_phone: string | null
  client_number: number; client_deleted_at: string | null
}
export type DateRange = 'all' | '7d' | '30d' | '31-90d'
export type TreatmentFilter = { q: string; typeId: string; payment: string; range: DateRange; includeArchived: boolean }
export const emptyTreatmentFilter: TreatmentFilter  // q '', typeId '', payment '', range 'all', includeArchived false
export const PAGE_SIZE = 100
export function filterTreatments(all: TreatmentListRow[], f: TreatmentFilter, now: Date): TreatmentListRow[] // newest first
```

- [ ] **Step 1:** Write `list.test.ts` with a `row(over)` helper (a base row: client `XXX_דנה לוי`, phone `0501234567`, type `שיאצו (60 דק')`, notes `כאב גב`, `treatment_date` 2026-12-01T08:00:00Z, no archive fields) and `now = new Date('2026-12-06T10:00:00Z')`. Tests, each with its assertion:
  - `finds a client name in either order`: `q:'דנה לוי'` and `q:'לוי דנה'` both return the row; `q:'  '` returns all rows.
  - `all words must match`: `q:'דנה כוסות'` returns nothing.
  - `finds phone typed any way`: `q` of `050-123 4567`, `0501234567`, `+972501234567` each return the row; `q:'05'` returns nothing.
  - `finds type name and notes`: `q:'שיאצו'` and `q:'כאב'` return the row.
  - `special characters do not crash`: `q` of `'(*\\'` returns an empty array (no throw).
  - `payment and type filters`: matching and non-matching `payment`, `typeId` values.
  - `date ranges`, rows dated now−6d, now−7d−1min, now−30d, now−30d−1min, now−90d, now−90d−1min, and now+1d: `7d` returns the first and last only; `30d` returns those plus the 7d+1min and the exact 30d ones; `31-90d` returns the 30d+1min and exact 90d ones only; `all` returns all.
  - `archive flag`: an archived treatment is hidden unless `includeArchived`; a live treatment whose `client_deleted_at` is set is shown even when the flag is off.
  - `newest first`.
- [ ] **Step 2:** `npm test` → `list.test.ts` fails (module missing).
- [ ] **Step 3:** Implement in `list.ts`. Search text folded like the clients search (trim, lower case, single spaces) and split on spaces; every word must match one of: client first or last name, type name, notes (substring), or, for a digit-only word of at least 3 digits, the normalized client phone (`normalizePhone`). Range uses `now` minus whole 24-hour days: `7d` ≥ now−7d; `30d` ≥ now−30d; `31-90d` < now−30d and ≥ now−90d.
- [ ] **Step 4:** `npm test` → all pass; `npx tsc --noEmit` clean.
- [ ] **Step 5:** Commit `feat(treatments): add treatment list filtering`.

### Task 2: Search page and menu

**Files:** Modify `queries.ts`, `AdminSidebar.tsx`. Create `TreatmentList.tsx`, `treatments/page.tsx`, `treatments/loading.tsx`.

**Consumes:** `TreatmentListRow`, `filterTreatments`, `emptyTreatmentFilter`, `PAGE_SIZE`, `listTreatmentTypes`, `paymentLabels`, `paymentLabel`.

**Produces:** `listAllTreatments(): Promise<TreatmentListRow[]>` in `queries.ts`; route `/admin/treatments`.

- [ ] **Step 1:** Implement `listAllTreatments`: select `id, client_id, treatment_date, price, payment_method, notes, deleted_at, treatment_type_id, treatment_types(name), clients(first_name, last_name, phone, client_number, deleted_at)`, ordered by `treatment_date` descending, read in pages of 1,000 like `listClients`, flattened to the row type.
- [ ] **Step 2:** `TreatmentList({ rows, types })` (client component, patterned on `ClientList`): search box (`type="search"`, placeholder `חיפוש לפי שם, טלפון, סוג טיפול או הערות`), type select (`כל הסוגים`), payment select (`כל אמצעי התשלום`), date select (`הכל`, `7 ימים אחרונים`, `30 ימים אחרונים`, `31–90 ימים אחורה`), "כולל ארכיון" checkbox, count line `N טיפולים`, rows (date and time, client name with `בארכיון` label when the client is archived, type, price, payment, `בארכיון` label on archived treatments) each linking to `/admin/clients/{client_id}/treatments/{id}`, "הצגת עוד" adding `PAGE_SIZE`; empty states (no treatments at all / no matches). `now` is taken once per render with `new Date()`.
- [ ] **Step 2b:** Page: heading `טיפולים`, link button `טיפול חדש` to `/admin/treatments/new` (same style as `לקוחה חדשה`), then the list. `loading.tsx` re-exports the clients loading skeleton.
- [ ] **Step 3:** Sidebar: add `{ href: '/admin/treatments', label: 'טיפולים', icon: '💆' }` to `navItems` between clients and treatment types; remove `💆 טיפולים` from `comingSoon`.
- [ ] **Step 4:** `npx tsc --noEmit` and `npm test` pass. In the browser on port 3001: typing filters on every keystroke, each filter works, the count changes, "הצגת עוד" appears only above 100 rows.
- [ ] **Step 5:** Commit `feat(treatments): add the treatments search page`.

### Task 3: New treatment from the list

**Files:** Create `ClientPicker.tsx`, `treatments/new/page.tsx`.

**Consumes:** `listClients`, `filterClients`, `ClientSummary`.

**Produces:** route `/admin/treatments/new`.

- [ ] **Step 1:** `ClientPicker({ clients })`: search box (same placeholder as the clients list), list of `filterClients(clients, { q, includeInactive: false, includeArchived: false })`, each row a link to `/admin/clients/{id}/treatments/new`; empty state `לא נמצאו לקוחות פעילות`. Page: heading `טיפול חדש: בחירת לקוחה`, the picker, a cancel link to `/admin/treatments`.
- [ ] **Step 2:** `npx tsc --noEmit` passes; in the browser, choosing a client opens the existing form and saving lands on that client's page.
- [ ] **Step 3:** Commit `feat(treatments): add the client picker for a new treatment`.

### Task 4: Treatment card

**Files:** Create `clients/[id]/treatments/[treatmentId]/page.tsx`. Modify `TreatmentHistory.tsx`, `.../[treatmentId]/edit/page.tsx`.

**Consumes:** `getClient`, `getTreatment`, `listTreatmentTypes`, `paymentLabel`, `formatDate`, `toLocalInput`, `ArchiveTreatmentButtons`, `ComingSoon`.

**Produces:** the card route; history rows link to it.

- [ ] **Step 1:** Card page (Server Component): `notFound()` when the client or treatment is missing. Header with client name (link to the client page) and badges (`בארכיון` for the treatment). Details list as in the spec (type, date and time via `toLocalInput`, length, price, payment, who else paid, notes, created, updated, archive date and reason). Buttons only when the client is not archived: a `עריכה` link to `/edit` and `ArchiveTreatmentButtons` for a live treatment; only `ArchiveTreatmentButtons` (restore) for an archived one. Placeholders `חבילת טיפולים`, `שובר`, `תשלום וקבלה` via `ComingSoon`. Links `→ חזרה לכרטיס הלקוחה` and `לכל הטיפולים`.
- [ ] **Step 2:** `TreatmentHistory`: row links go to the card (`/admin/clients/{client_id}/treatments/{id}`).
- [ ] **Step 3:** Edit page: redirect to the card when the treatment is archived; remove the now unused read-only details block and its imports.
- [ ] **Step 4:** `npx tsc --noEmit`, `npm test` and `npm run build` pass. Browser: card of a live treatment (edit, archive), of an archived one (restore), of an archived client's treatment (no buttons), a wrong id (not found), the three placeholders.
- [ ] **Step 5:** Commit `feat(treatments): add the treatment card`.

### Task 5: Finish

- [ ] **Step 1:** Phone-width check of the list, the picker and the card.
- [ ] **Step 2:** `docs/TODO.md`: note the search page and card as done in section 2; list any new gaps found.
- [ ] **Step 3:** Commit `docs: update to-do list`. Ask the user before pushing; report what was not checked.
