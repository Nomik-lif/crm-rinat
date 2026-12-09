# Treatments Module Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rinat manages treatment types and records, edits, archives and restores treatments from the client card, with warnings that never block.

**Architecture:** Same shape as the clients module. Server Components read through the logged-in user's Supabase client, Server Actions write, and every rule (time conversion, prefill, warnings, validation, permissions) is a pure function in `src/lib/treatments/`, tested with Vitest.

**Tech Stack:** Next.js 14.2 App Router, Supabase (`@supabase/ssr`), Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-06-treatments-module-design.md`

## Global Constraints

- Branch `feature/treatments` from `origin/develop`; pull request into `develop`. Never touch `main` or production `qzyyofvgxiliuonutrao`.
- Dev project `ggtdotmxseqoptnvwfpk`. Confirm `supabase/.temp/project-ref` holds it before any `supabase db push`. Schema changes only through `supabase/migrations/*.sql`.
- The dev database differs from the migration files: trust the spec's "Database changes", and check a column exists before using it.
- No physical deletion. No service-role key.
- No `revalidatePath`; the browser calls `router.refresh()`.
- TypeScript strict, no `any`. UI text Hebrew and RTL; code and comments English.
- Edge runtime; no Node-only APIs. Times shown and entered in `Asia/Jerusalem`, stored UTC.
- Prices are whole shekels. Warnings never disable Save.
- Modal before archive and restore; toast after success; skeleton loaders; friendly Hebrew errors; typed values kept after a failed save.
- Commit messages end with the session's attribution line.
- The user is not a developer (click-by-click instructions), and their dev server shares `.next` with `npm run build`: ask them to restart it after a build.

## Review Focus

1. Date/time around Israel's clock changes and midnight: shown exactly as entered; a skipped hour is rejected. (Task 2)
2. Price exactly 15% off does not warn; a missing or 0 reference price never warns; price `0` saves. (Task 2)
3. Double-tapping Save on a phone must not create two treatments. (Task 5)
4. A treatment id belonging to another client, or a malformed id, shows "not found". (Task 4)
5. A form left open while the client is archived or made inactive, or the type switched off: the save is refused with a Hebrew message and typed values stay. (Tasks 2, 5)

## File Structure

| File | Responsibility |
|---|---|
| `supabase/migrations/20261206000002_treatments_module.sql` | Payment values, archive policies, audit, preload |
| `src/lib/treatments/time.ts` | Jerusalem wall time to and from UTC |
| `src/lib/treatments/rules.ts` | Payment labels, prefill, warnings, who may add |
| `src/lib/treatments/validation.ts` | Form strings to database values (treatment and type) |
| `src/lib/treatments/queries.ts` | Reads |
| `src/lib/actions/treatments.ts`, `src/lib/actions/treatment-types.ts` | Writes |
| `src/app/(admin)/admin/treatment-types/` | `page.tsx`, `loading.tsx` |
| `src/app/(admin)/admin/clients/[id]/treatments/` | `new/page.tsx`, `[treatmentId]/edit/page.tsx`, `loading.tsx` |
| `src/components/treatments/` | `TreatmentTypes.tsx`, `TreatmentForm.tsx`, `TreatmentHistory.tsx`, `ArchiveTreatmentButtons.tsx` |
| Modified | `clients/[id]/page.tsx`, `AdminSidebar.tsx`, `Toast.tsx`, `src/types/database.ts` |

---

### Task 1: Database

**Files:** Create the migration. Replace `src/types/database.ts`.

**Produces:** `treatments.payment_method` accepts the eight English values; owners can read, archive and restore treatments; six rows in `treatment_types`.

- [ ] **Step 1:** `git fetch && git switch -c feature/treatments origin/develop` (the untracked spec and plan come along), commit those two documents only.
- [ ] **Step 2:** Write the migration:

```sql
-- Treatments module: align payment values, allow archive/restore, audit, preload types
ALTER TABLE treatments DROP CONSTRAINT IF EXISTS treatments_payment_method_check;
ALTER TABLE treatments ADD CONSTRAINT treatments_payment_method_check
  CHECK (payment_method IN ('cash','credit','bit','paybox','transfer','voucher','package','pending'));

-- Without these an owner cannot see, and so cannot archive or restore, an archived row
DROP POLICY IF EXISTS "owner: select archived" ON treatments;
CREATE POLICY "owner: select archived" ON treatments FOR SELECT
  USING (is_owner() AND deleted_at IS NOT NULL);
DROP POLICY IF EXISTS "owner: update archived" ON treatments;
CREATE POLICY "owner: update archived" ON treatments FOR UPDATE
  USING (is_owner() AND deleted_at IS NOT NULL) WITH CHECK (is_staff());

CREATE UNIQUE INDEX IF NOT EXISTS treatment_types_name_key ON treatment_types (btrim(name));

-- Same function as before, falling back to the logged-in user
CREATE OR REPLACE FUNCTION write_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (performed_by, medium, is_agent, change_summary,
                         table_name, record_id, operation, data_before, data_after)
  VALUES (
    COALESCE(NULLIF(current_setting('app.user_id', true), '')::UUID, auth.uid()),
    COALESCE(NULLIF(current_setting('app.medium', true), ''), 'system'),
    COALESCE(NULLIF(current_setting('app.is_agent', true), ''), 'false')::BOOLEAN,
    TG_OP || ' on ' || TG_TABLE_NAME, TG_TABLE_NAME, COALESCE(NEW.id, OLD.id), TG_OP,
    CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END,
    CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END
  );
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- an audit failure never blocks the action
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_treatments_audit ON treatments;
CREATE TRIGGER trg_treatments_audit AFTER INSERT OR UPDATE OR DELETE ON treatments
  FOR EACH ROW EXECUTE FUNCTION write_audit_log();

INSERT INTO treatment_types (name, duration_minutes, default_price)
SELECT * FROM (VALUES
  ('עיסוי (60 דק'')', 60, 280),
  ('עיסוי עם אבנים חמות (75 דק'')', 75, 320),
  ('עיסוי עם אבנים חמות (90 דק'')', 90, 350),
  ('עיסוי קצר (50 דק'')', 50, 250),
  ('שיאצו (60 דק'')', 60, 280),
  ('שיאצו (75 דק'')', 75, 320)
) AS seed(name, duration_minutes, default_price)
WHERE NOT EXISTS (SELECT 1 FROM treatment_types);
```

- [ ] **Step 3:** Check the project ref, then `npx supabase db push`. If the CLI is not logged in, stop and walk the user through it; do not apply SQL another way without asking.
- [ ] **Step 4:** Verify on dev: constraint definition lists `paybox`; `select count(*) from treatment_types` is 6; two new policies and `trg_treatments_audit` exist.
- [ ] **Step 5:** Regenerate types: `npx supabase gen types typescript --project-id ggtdotmxseqoptnvwfpk > src/types/database.ts` (check the file is UTF-8 without BOM; run in Git Bash). `npx tsc --noEmit` passes.
- [ ] **Step 6:** Commit `feat(db): prepare treatments tables`.

### Task 2: Rules

**Files:** Create `src/lib/treatments/{time,rules,validation}.ts` and `{time,rules,validation}.test.ts`.

**Produces:**

```ts
// time.ts  (value format of <input type="datetime-local">: 'YYYY-MM-DDTHH:mm')
toLocalInput(date: Date): string
fromLocalInput(value: string): Date | null
// rules.ts
type PaymentMethod = 'cash'|'credit'|'bit'|'paybox'|'transfer'|'voucher'|'package'|'pending'
paymentLabels: Record<PaymentMethod, string>   // מזומן, אשראי, ביט, פייבוקס, העברה, שובר, חבילה, טרם שולם
type TypeOption = { id: string; name: string; default_price: number | null; duration_minutes: number | null; is_active: boolean }
referencePrice(special: number | null, type: TypeOption | undefined): number | null
prefill(special: number | null, type: TypeOption): { price: string; duration_minutes: string }
priceWarning(price: string, reference: number | null): string | null
dateWarning(local: string, now: Date): string | null
voucherNote(method: string): string | null
addBlockReason(client: { is_active: boolean; deleted_at: string | null }): string | null
// validation.ts
type TreatmentFormValues = { treatment_type_id: string; date: string; duration_minutes: string; price: string; payment_method: string; payer_name: string; notes: string }
parseTreatmentForm(v): { ok: true; data: TreatmentData } | { ok: false; errors: Partial<Record<keyof TreatmentFormValues, string>> }
  // TreatmentData: treatment_type_id, treatment_date (ISO UTC), duration_minutes, price, payment_method, payer_name, notes
toUpdate(data: TreatmentData, locked: boolean): Partial<TreatmentData>   // locked: drops price and payment_method
type TypeFormValues = { name: string; default_price: string; duration_minutes: string; is_active: boolean }
parseTypeForm(v): { ok: true; data: {name, default_price, duration_minutes, is_active} } | { ok: false; errors }
```

- [ ] **Step 1:** Write the tests:

```ts
// time.test.ts
it('summer and winter offsets', () => {
  expect(fromLocalInput('2026-07-01T10:00')?.toISOString()).toBe('2026-07-01T07:00:00.000Z')
  expect(fromLocalInput('2026-12-01T10:00')?.toISOString()).toBe('2026-12-01T08:00:00.000Z')
})
it('round trips around midnight', () =>
  expect(toLocalInput(fromLocalInput('2026-12-01T00:00')!)).toBe('2026-12-01T00:00'))
it('rejects the skipped hour', () => expect(fromLocalInput('2026-03-27T02:30')).toBeNull())
it('takes the first of a repeated hour', () =>
  expect(fromLocalInput('2026-10-25T01:30')?.toISOString()).toBe('2026-10-24T22:30:00.000Z'))
it.each(['', 'abc', '2026-02-30T10:00'])('rejects %s', (v) => expect(fromLocalInput(v)).toBeNull())

// rules.test.ts
const type = { id: 't', name: 'x', default_price: 280, duration_minutes: 60, is_active: true }
it('personal price wins', () => {
  expect(prefill(200, type)).toEqual({ price: '200', duration_minutes: '60' })
  expect(prefill(null, type)).toEqual({ price: '280', duration_minutes: '60' })
  expect(prefill(0, type).price).toBe('0')
})
it('empties fields the type lacks', () =>
  expect(prefill(null, { ...type, default_price: null, duration_minutes: null })).toEqual({ price: '', duration_minutes: '' }))
it('warns only beyond 15%', () => {
  expect(priceWarning('322', 280)).toBeNull()
  expect(priceWarning('238', 280)).toBeNull()
  expect(priceWarning('323', 280)).toBeTruthy()
  expect(priceWarning('237', 280)).toBeTruthy()
})
it('no reference, no warning', () => {
  expect(priceWarning('500', null)).toBeNull()
  expect(priceWarning('500', 0)).toBeNull()
  expect(priceWarning('', 280)).toBeNull()
})
it('warns beyond 24 hours either way', () => {
  const now = new Date('2026-12-06T10:00:00Z') // 12:00 in Israel
  expect(dateWarning('2026-12-05T12:00', now)).toBeNull()
  expect(dateWarning('2026-12-05T11:59', now)).toBeTruthy()
  expect(dateWarning('2026-12-07T12:01', now)).toBeTruthy()
})
it('blocks inactive and archived clients', () => {
  expect(addBlockReason({ is_active: true, deleted_at: null })).toBeNull()
  expect(addBlockReason({ is_active: false, deleted_at: null })).toBe('לקוחה לא פעילה')
  expect(addBlockReason({ is_active: true, deleted_at: '2026-01-01' })).toBeTruthy()
})

// validation.test.ts
const ok = { treatment_type_id: 't', date: '2026-12-01T10:00', duration_minutes: '', price: '0', payment_method: 'pending', payer_name: ' ', notes: '' }
it('accepts price 0 and blanks as null', () => {
  const r = parseTreatmentForm(ok)
  expect(r.ok && r.data).toMatchObject({ price: 0, duration_minutes: null, payer_name: null, notes: null, treatment_date: '2026-12-01T08:00:00.000Z' })
})
it.each([['treatment_type_id', ''], ['date', ''], ['price', ''], ['price', '-5'], ['price', '12.5'], ['payment_method', 'מזומן'], ['duration_minutes', '0']])(
  'rejects %s=%s', (key, value) => {
    const r = parseTreatmentForm({ ...ok, [key]: value })
    expect(!r.ok && r.errors[key as keyof typeof ok]).toBeTruthy()
  })
it('locked update keeps money fields out', () => {
  const r = parseTreatmentForm(ok)
  if (!r.ok) throw new Error('invalid')
  expect(toUpdate(r.data, true)).not.toHaveProperty('price')
  expect(toUpdate(r.data, true)).not.toHaveProperty('payment_method')
})
it('type needs a name; price and length optional', () => {
  expect(parseTypeForm({ name: ' ', default_price: '', duration_minutes: '', is_active: true }).ok).toBe(false)
  const r = parseTypeForm({ name: ' שיאצו ', default_price: '', duration_minutes: '', is_active: true })
  expect(r.ok && r.data).toMatchObject({ name: 'שיאצו', default_price: null, duration_minutes: null })
})
```

- [ ] **Step 2:** `npm test` → the new files fail (modules missing).
- [ ] **Step 3:** Implement. Time conversion:

```ts
export function toLocalInput(date: Date): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** Israel is UTC+2 or +3: keep the offset that reproduces the typed wall time (+3 first). */
export function fromLocalInput(value: string): Date | null {
  const wall = Date.parse(`${value}:00Z`)
  if (Number.isNaN(wall)) return null
  for (const hours of [3, 2]) {
    const date = new Date(wall - hours * 3_600_000)
    if (toLocalInput(date) === value) return date
  }
  return null
}
```

Price warning compares `Math.abs(price - ref) * 100 > ref * 15`. Messages: price `המחיר שונה ביותר מ-15% מהמחיר הרגיל (₪<ref>)`; date `התאריך רחוק ביותר מ-24 שעות מעכשיו`; voucher `עדיין אי אפשר לקשר שובר מסוים`; archived block `הלקוחה בארכיון`. Duration: 1–600; price: `^\d{1,7}$`.
- [ ] **Step 4:** `npm test` → all pass.
- [ ] **Step 5:** Commit `feat(treatments): add treatment rules`.

### Task 3: Treatment types screen

**Files:** Create `queries.ts`, `actions/treatment-types.ts`, `treatment-types/{page,loading}.tsx`, `TreatmentTypes.tsx`. Modify `AdminSidebar.tsx`.

**Consumes:** `TypeOption`, `parseTypeForm`.

**Produces:** `listTreatmentTypes(): Promise<TypeOption[]>` (all, ordered by name); `saveTreatmentType(values: TypeFormValues, id?: string): Promise<ActionResult>` (`ActionResult` imported as a type from `@/lib/actions/clients`).

- [ ] **Step 1:** Write the query and action. Database error code `23505` returns `כבר קיים סוג טיפול בשם הזה`; an update matching no row is a failure.
- [ ] **Step 2:** Page and component: list (name, `₪`, minutes), add and edit form in place, "פעיל" checkbox on edit, "כולל לא פעילים" checkbox (unticked on each visit), empty state, errors under fields. After success: show the confirmation on the page and `router.refresh()`. Save disabled while pending. No delete button.
- [ ] **Step 3:** Add `{ href: '/admin/treatment-types', label: 'סוגי טיפולים', icon: '🌿' }` to `navItems`; keep the greyed `🌿 טיפולים`, changing its icon to `💆` so the two differ.
- [ ] **Step 4:** `npx tsc --noEmit` and `npm test` pass. In the browser (dev server; the user signs in): six types listed; add `XXX_ בדיקה`, add the same name again (friendly error, values kept), switch it off, tick the checkbox.
- [ ] **Step 5:** Commit `feat(treatments): add treatment types screen`.

### Task 4: History on the client card

**Files:** Modify `queries.ts`, `clients/[id]/page.tsx`. Create `TreatmentHistory.tsx`.

**Consumes:** `paymentLabels`, `addBlockReason`, `getClient`.

**Produces:**

```ts
type TreatmentRow = Database['public']['Tables']['treatments']['Row']
type TreatmentWithType = TreatmentRow & { treatment_types: { name: string } | null }
listTreatments(clientId: string): Promise<TreatmentWithType[]>   // includes archived; newest first
getTreatment(clientId: string, id: string): Promise<TreatmentRow | null>  // null for malformed id or other client's treatment
```

- [ ] **Step 1:** Write the two reads. `getTreatment` checks both ids against the UUID pattern (as `getClient` does) and filters on `client_id` and `id`.
- [ ] **Step 2:** `TreatmentHistory` (client component): rows with date and time (`Asia/Jerusalem`), type, price, payment label, first line of notes truncated; "כולל ארכיון" checkbox, unticked on each visit; archived rows labelled `בארכיון`; empty state. Rows link to the edit page, except when the client is archived (plain rows).
- [ ] **Step 3:** In the card, remove `היסטוריית טיפולים` from the placeholders and add the history section. Button `טיפול חדש`: a link when `addBlockReason` is null; for an inactive client a disabled grey button inside a `<span title="לקוחה לא פעילה">` with the same text visible beside it; no button for an archived client.
- [ ] **Step 4:** `npx tsc --noEmit` passes; card checked in the browser for an active and an inactive `XXX_` client.
- [ ] **Step 5:** Commit `feat(treatments): show history on the client card`.

### Task 5: Add, edit, archive, restore

**Files:** Create `actions/treatments.ts`, `TreatmentForm.tsx`, `ArchiveTreatmentButtons.tsx`, `clients/[id]/treatments/{new/page,[treatmentId]/edit/page,loading}.tsx`. Modify `Toast.tsx`.

**Consumes:** everything above.

**Produces:**

```ts
createTreatment(clientId: string, values: TreatmentFormValues): Promise<ActionResult>
updateTreatment(clientId: string, id: string, values: TreatmentFormValues): Promise<ActionResult>
archiveTreatment(clientId: string, id: string, reason: string): Promise<ActionResult>
restoreTreatment(clientId: string, id: string): Promise<ActionResult>
```

- [ ] **Step 1:** Actions, each requiring a user. Create: refuse with `addBlockReason`; refuse an inactive type (`סוג הטיפול כבר לא פעיל, בחרי אחר`). Update: refuse for an archived client or treatment; an inactive type is allowed only if unchanged; write `toUpdate(data, current.is_locked)`. Archive and restore follow `archiveClient`/`restoreClient`, filtered by `client_id` too, and refuse for an archived client. `ok.id` is the client id.
- [ ] **Step 2:** `TreatmentForm({ clientId, treatmentId?, initial, types, specialPrice, locked })`, patterned on `ClientForm` (kept values, `pending || saved` disables Save). Choosing a type always replaces price and length with `prefill(...)`; when `locked`, only length, and price and payment inputs are disabled. Initial values are never recalculated on open. Warnings appear under their fields in the amber style while typing. `types` = active ones plus the treatment's current type. Date input is `datetime-local`.
- [ ] **Step 3:** Pages. New: `notFound` for unknown client, redirect to the card when `addBlockReason`; initial date `toLocalInput(new Date())`, price = personal price or empty, payment `pending`. Edit: `notFound` when `getTreatment` is null, redirect when the client is archived; an archived treatment shows its details read-only with only the restore button.
- [ ] **Step 4:** `ArchiveTreatmentButtons` mirrors `ConfirmArchiveButtons` (optional reason; texts about the treatment). Toast keys: `treatment_created` הטיפול נשמר, `treatment_updated` השינויים נשמרו, `treatment_archived` הטיפול הועבר לארכיון, `treatment_restored` הטיפול שוחזר. Success goes to the client card with the key.
- [ ] **Step 5:** `npm test`, `npx tsc --noEmit`, `npm run build` pass.
- [ ] **Step 6:** Commit `feat(treatments): add, edit, archive and restore treatments`.

### Task 6: Walk-through and pull request

- [ ] **Step 1:** On dev with an `XXX_` client, run the spec's Testing walk-through, plus: double-tap Save (one row); a treatment id under another client's address (not found); archive the client in a second tab, then save in the first (refused, values kept); phone width.
- [ ] **Step 2:** Check in the database that the archived-then-restored treatment has `audit_log` rows with `performed_by` set.
- [ ] **Step 3:** Ask the user before pushing; open the pull request into `develop`. Report that production still lacks both the clients and treatments migrations and staff registration.
