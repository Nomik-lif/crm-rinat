# Treatments Module — Design

Date: 2026-12-06. Status: approved.

## Intent
Rinat records each treatment from the client's card, sees the client's history there, and manages the list of treatment types. Warnings catch typing mistakes without ever stopping her. This saves admin time and is the base for vouchers and reports.

**Not in this step:** voucher entry or choosing a specific voucher (next module), packages, receipts and financial locking, a list of all treatments, reports, appointments.

**Failure would be:** a warning that blocks saving, a treatment physically deleted, a past treatment changing because its type was edited, or a form that is awkward on a phone.

## Approaches
- **A. Separate page for the form (chosen).** Matches the client screens, has room for warnings on a phone. One extra screen change.
- **B. Form opening inside the client card.** One screen change fewer, but the card gets long and crowded on a phone.

## Screens
| Address | Content |
|---|---|
| `/admin/treatment-types` | List with name, price, length; add and edit; "include inactive" checkbox |
| `/admin/clients/[id]` | "טיפול חדש" button and treatment history (newest first), replacing the "history" placeholder; "include archived" checkbox |
| `/admin/clients/[id]/treatments/new` | Treatment form |
| `/admin/clients/[id]/treatments/[treatmentId]/edit` | Same form, prefilled; archive button |

- Side menu: new item "סוגי טיפולים". The greyed "טיפולים" item stays (a list of all treatments is later).
- History rows show date, type, price, payment, and the start of the notes; a row opens the edit page.
- Same toasts, skeleton loaders, friendly Hebrew errors and kept-values-on-failure as the clients screens.

## Treatment types
- Fields: name (required, unique ignoring spaces at the ends), usual price (optional, whole shekels), length in minutes (optional), active.
- Preloaded when the list is empty (typical values, editable later):

| Name | Length (minutes) | Usual price (₪) |
|---|---|---|
| עיסוי (60 דק') | 60 | 280 |
| עיסוי עם אבנים חמות (75 דק') | 75 | 320 |
| עיסוי עם אבנים חמות (90 דק') | 90 | 350 |
| עיסוי קצר (50 דק') | 50 | 250 |
| שיאצו (60 דק') | 60 | 280 |
| שיאצו (75 דק') | 75 | 320 |

- No deletion. A type is switched off; it disappears from the new-treatment form but stays on past treatments (and in the edit form of a treatment that already uses it).

## Treatment fields
| Field | Rule |
|---|---|
| Type | Required |
| Date and time | Required, preset now, `Asia/Jerusalem` |
| Length (minutes) | Optional, filled from the type |
| Price (₪) | Required, whole shekels, 0 allowed |
| Payment | Required, preset "not yet paid" |
| Someone else paid | Optional name |
| Notes | Optional free text |

- **Price prefill:** the client's personal price if set, otherwise the type's usual price, otherwise empty. Changing the type always refills price and length, replacing anything typed in them (the client's personal price still wins for price). If the new type has no length or usual price, that field is emptied. Opening an existing treatment never changes its values.
- The saved price belongs to the treatment; later price changes do not affect it.

## Warnings (never block saving)
Shown under the field while typing.
- Price differs by more than 15% from the prefill figure above. No figure (or a figure of 0) means no warning.
- Date more than 24 hours before or after now (on new and edit).
- Payment is "voucher": a note that the specific voucher cannot be linked yet.

## Payment values
Stored in English, shown in Hebrew: `cash` מזומן, `credit` אשראי, `bit` ביט, `paybox` פייבוקס, `transfer` העברה, `voucher` שובר, `package` חבילה, `pending` טרם שולם.
This settles the conflict between the schema draft (Hebrew) and CLAUDE.md (English).

## Editing and archiving
- A treatment can be edited. Archiving asks for confirmation with an optional reason and sets `deleted_at`, `deleted_by`, `deletion_reason`. Restoring clears them.
- If `is_locked` is true (nothing sets it yet), price and payment cannot be changed in the form or the server action.
- Archived client: history is visible and read-only; no new treatment.
- Inactive client: the "טיפול חדש" button is greyed out and disabled, with the tooltip "לקוחה לא פעילה" (also shown as visible text, because phones have no hover), until the client is made active again. The new-treatment address and the save action refuse too. History stays visible and existing treatments can still be edited.

## Database changes (migration file, dev first)
The real dev database was checked on 2026-12-06 and differs from the migration files.
1. Replace `treatments_payment_method_check` with the eight values above (dev lacks `paybox`; a database built from the files has Hebrew values).
2. Add read and update policies so owners can see, archive and restore treatments. Without them this is expected to fail.
3. Add the audit trigger on `treatments` (dev has no audit triggers at all), and have the audit record the logged-in user.
4. Preload the six treatment types if the table is empty.
5. Regenerate `src/types/database.ts`.

The migration must work both on dev and on a database built from the earlier files. Before pushing, confirm `supabase/.temp/project-ref` is the dev project.

## Known gaps left for later
- Dev `vouchers` lacks `voucher_number`, `treatment_type_id`, `redeemed_by`, `scheduled_send`: fix in the vouchers module.
- `clients` also has no audit trigger on dev.
- The `receipts` payment values in the migration files are still Hebrew.
- Production still lacks the clients migration and staff registration.

## Constraints
- Next.js 14 on Cloudflare Pages (`next-on-pages`, edge runtime).
- No `revalidatePath` in actions that stay on a page; use `router.refresh()`.
- Server Components by default; the logged-in user's permissions apply (no service-role key).
- TypeScript strict, no `any`. Feature branch from `develop`, merged by pull request.

## Testing
Automated tests for the price prefill, warning and validation rules, including Israel time across daylight saving. Type check and production build. Walk-through on dev with an `XXX_` client: add a type, add a treatment, trigger each warning and save anyway, edit, archive, restore, switch a type off, phone-width check.

## Left to the builder
Component structure, visual styling, how the history is loaded.
