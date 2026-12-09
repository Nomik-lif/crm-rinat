# Clients Module — Design

Date: 2026-12-06. Status: approved.

## Intent
Rinat can find, add, view, edit, archive and restore clients, in Hebrew (RTL), on a laptop or an Android phone. This saves admin time, reduces errors, and is the base for treatments and vouchers.

**Not in this step:** treatments or vouchers on the card, the dashboard alerts, importing existing clients, related clients, second phone, profile photo, separate private notes.

**Failure would be:** a client physically deleted, an inactive or archived client showing up without Rinat asking for it, or screens that are awkward on a phone.

## Approaches
- **A. Separate pages (chosen).** List, new, card, edit. Works well on a phone, simplest to maintain. Short load between screens.
- **B. One screen with a side panel.** Quicker on a laptop, but needs a second layout for phones.

## Screens
| Address | Content |
|---|---|
| `/admin/clients` | Active, non-archived clients sorted by name; search by name or phone; two checkboxes (see Search); "new client" button; skeleton loader |
| `/admin/clients/new` | Form |
| `/admin/clients/[id]` | All details; edit and archive buttons |
| `/admin/clients/[id]/edit` | Same form, prefilled |

- The admin side menu folds into a menu button on small screens.
- A successful save or archive shows a short confirmation message (toast).
- Errors are in friendly Hebrew; typed values are kept after a failed save.

## Search
- By default, the list and search show only clients who are active **and** not archived.
- Checkbox "include inactive" adds inactive clients. Checkbox "include archived" adds archived clients (including archived ones that were inactive). Both are unticked on every fresh visit.
- Added clients are clearly labelled "inactive" or "archived".
- An archived client's card has no edit or archive button, only a "restore" button.
- The duplicate suggestion on the new-client form checks all clients, including inactive and archived, and labels them.

## Fields
| Field | Rule |
|---|---|
| Client number | Automatic running number, shown to Rinat. The existing UUID stays as the internal ID |
| Created, updated | Automatic |
| Active | Preset yes; can be changed on the edit screen. Inactive clients are hidden unless "include inactive" is ticked |
| First name, last name | Required |
| Gender | Required, preset female |
| Marketing consent | Unticked by default. Ticking records the consent date; unticking records the revocation date |
| Phone | Optional to save; **missing phone = incomplete card** (marked on list and card) |
| Birthday (day/month), birth year | Optional; impossible dates rejected |
| Email, address, notes | Optional |
| Referral source | "Coming soon" placeholder (see Placeholders) |
| Personal price | Optional, whole shekels |

When the name closely resembles, or the phone equals, an existing client, the new-client form shows a suggestion. It never blocks saving.

## Placeholders (proof of concept)
Features that come later are shown greyed out and disabled, with the tooltip "בקרוב..." and a small "בקרוב" label, because phones have no hover.
- Form and card fields: referral source, second phone, profile photo, linked clients.
- Card sections: treatment history, vouchers, medical questionnaire, appointments, packages.
- Side menu: treatments, vouchers, reports, calendar.

## Archiving
A confirmation window with an optional reason. It sets `deleted_at`, `deleted_by`, `deletion_reason`. Nothing is physically deleted. Every query filters `deleted_at IS NULL` explicitly unless archived clients were asked for, because owners are allowed to read archived rows.

## Restoring
A confirmation window, then `deleted_at`, `deleted_by` and `deletion_reason` are cleared and a success message shown. The client keeps her previous active/inactive setting. The edit address of an archived client redirects to her card.

## Database fixes (dev first)
1. **Register staff.** `public.users` is empty, so nobody can read or save clients. Add both existing logins with role `owner`. This is data, not a schema change, and must be repeated for production.
   - Why `owner` for both: the `admin` role cannot archive (it may not read the archived row it just changed). The PRD gives Noam full access in the MVP. This differs from the comment in the security migration, which describes Noam as `admin`.
2. **Migration:** add `allow_marketing` (default false), `marketing_consent_at`, `marketing_revoked_at` if missing, and `client_number` (unique, auto-assigned).
3. Regenerate `src/types/database.ts`, which is out of date.

## Constraints
- Next.js 14 on Cloudflare Pages (`next-on-pages`, edge runtime).
- Server Components by default; the logged-in user's permissions apply (no service-role key).
- Schema changes only through migration files. TypeScript strict, no `any`.
- Timestamps shown in `Asia/Jerusalem`.
- Work on a `feature/` branch, merged to `develop` by pull request. Production is untouched.

## Testing
Type check and production build, then a walk-through on dev with clients whose names start `XXX_`: add, search, edit, marketing tick and untick, mark inactive, archive, restore, both search checkboxes, and a phone-width check.

## Left to the builder
Component structure, visual styling, search implementation, how toasts are done, which automated tests to add.
