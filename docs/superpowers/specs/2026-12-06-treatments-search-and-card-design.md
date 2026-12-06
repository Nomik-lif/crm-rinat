# Treatments Search Page and Treatment Card — Design

Date: 2026-12-06. Status: approved.

## Intent
Rinat can find any treatment across all clients with a live search and filters, open a treatment's own page (its "card"), and start a new treatment from the list. Today treatments are reachable only through a client, and the edit form doubles as the only treatment page. The card is also the place where vouchers, packages and receipts will appear later.

**Not in this step:** voucher, package, receipt or payment-detail features (placeholders only), sorting by column, totals or export, saving filters in the address, purging old treatments.

**Failure would be:** a search that lags on a phone, an archived treatment showing up unasked, or a card that lets someone edit a treatment of an archived client.

## Approaches (search)
- **A. Load once, filter in the browser (chosen).** Same method as the client search. Instant on every keystroke. Volume is about 150–200 treatments a year, with purging of old data planned after 7–8 years, so the list stays at roughly 1,500 rows at most.
- **B. Ask the server on every keystroke.** Scales further but waits on the network each time, and is more complex. Rejected.

## Screens
| Address | Content |
|---|---|
| `/admin/treatments` | Search, filters, list, "טיפול חדש" button; skeleton loader |
| `/admin/treatments/new` | Pick a client, then continue to the existing new-treatment form |
| `/admin/clients/[id]/treatments/[treatmentId]` | Treatment card (new) |
| `/admin/clients/[id]/treatments/[treatmentId]/edit` | Existing edit form |

- Side menu: "טיפולים" becomes a working item (no longer greyed out) pointing to `/admin/treatments`.
- A row in the list, and a row in a client's treatment history, opens the card (not the edit form).

## Search page
- **Search box**, applied on every keystroke, matches: client first and last name (either order), phone (any typing of the same number, using the existing phone normalizing; at least 3 digits), treatment type name, and notes. Several words must all match.
- **Filters** (all combine): treatment type (every type, including switched-off ones); payment method (the eight values); date, one choice: הכל (preset), 7 ימים אחרונים, 30 ימים אחרונים, 31–90 ימים אחורה.
  - Date ranges are measured back from now in whole days: 7 days = from 7×24 hours ago onward; 30 days likewise; 31–90 = older than 30 days and not older than 90. Future-dated treatments count under הכל, 7 and 30.
- **"כולל ארכיון"** checkbox, unticked on every visit. Archived treatments are labelled. A treatment of an archived client is shown with the client labelled "בארכיון".
- **Result count** shown ("N טיפולים"). Filters reset on every visit.
- **List row:** date and time (`Asia/Jerusalem`), client name, type, price, payment label. Newest first.
- The first 100 results are shown with a "הצגת עוד" button that adds 100 more; the count always shows the full total.
- Empty states: no treatments at all, and no matches.

## New treatment from the list
`/admin/treatments/new` shows a client search (name, phone, number; active, non-archived clients only, with the existing client search rules) and a list. Choosing a client opens `/admin/clients/[id]/treatments/new`; saving returns to that client's page as today. Cancel returns to the treatments list.

## Treatment card
- Read-only: client (a link to the client's page), type, date and time, length, price, payment, who else paid, notes, created and updated times, and for an archived treatment the archive date and reason.
- Buttons: edit and archive for a live treatment; restore for an archived one. None of them when the client is archived (card is read-only).
- Greyed "coming soon" placeholders, using the existing `ComingSoon` component: חבילת טיפולים, שובר, תשלום וקבלה.
- Links: back to the client's page, and to all treatments.
- The edit page of an archived treatment redirects to the card; the card replaces its read-only view.
- A treatment id belonging to another client, or a malformed one, shows "not found".

## Data
- One read for the list: every treatment (archived included, for owners) with client name, phone and number, client archived flag, and type name; read in pages of 1,000 like the clients list. Search text is filtered in the browser and never reaches a query.
- No database changes.

## Constraints
- Next.js 14 on Cloudflare Pages (edge); no `revalidatePath`; the logged-in user's permissions apply.
- TypeScript strict, no `any`; Hebrew RTL UI; skeleton loaders; friendly errors.
- Built on the branch `feature/admin-entry-link`, which will become one pull request with the home-page login button.

## Testing
Automated tests for the filtering function: name in either order, phone in each typing, type name and notes, several words, each date range at its boundaries, payment and type filters, the archive flag, and the 100-row limit. Type check and production build. Walk-through on dev with `XXX_` clients: search on every keystroke, each filter, show more, archive and restore from the card, the new-treatment flow, phone width.

## Documentation to update
`docs/TODO.md`: add this feature as done; add the purge idea (treatments older than 7–8 years, policy to be decided) to the open questions.

## Left to the builder
Component structure and styling, how the rows are laid out on a phone.
