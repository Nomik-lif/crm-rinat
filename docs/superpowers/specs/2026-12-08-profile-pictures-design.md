# Client profile pictures: design

Date: 2026-12-08. Status: waiting for approval. Target: DEV only.

## Why

The client card has an empty picture placeholder. Rinat should be able to give a client a picture, so the
client is easy to recognise in the list and on the card.

## What you will see

**Client card.** Clicking the picture circle:

- No picture yet: opens the "add picture" window.
- Has a picture: shows it enlarged (up to 500 px, smaller on a phone), with three buttons:
  re-crop, replace, remove.

**Add picture window:**

- Choose a file (on a phone this includes the camera), drag and drop, or paste a copied picture (computer).
- "Search in Google" button: opens Google Images in a new tab with `"First Last" OR ("First" "Last")`.
  You copy a picture there and paste it back. Only the name is sent to Google.
- Then crop (square), zoom and rotate, and save. The circle shape is only how it is displayed.

**Client list.** A small round thumbnail in each row; the grey silhouette when there is no picture.

All text is Hebrew.

## The three saved pictures

| Version | Size | Used for |
|---|---|---|
| Thumbnail | 192 x 192 | list rows and card circle |
| Enlarged | 500 x 500 | click to view |
| Uncropped | longest side 600 | re-crop |

- JPEG, quality about 82%. A picture is never enlarged.
- On the first crop, the two small versions are cut from the full photo, before it is shrunk to 600.
- If the cropped area is under 200 px, a warning appears; saving is still allowed.

## Rules

| Action | Uncropped | Thumbnail and enlarged |
|---|---|---|
| Re-crop | kept | replaced |
| Upload a new picture | replaced | replaced |
| Remove (after a confirmation window) | deleted | deleted |

- Old versions are **not** kept. This is a deliberate exception to the "never physically delete client data"
  rule, for picture files only. It will be written into `CLAUDE.md`.
- Archiving a client keeps the pictures; restoring brings them back. Pictures of an archived client cannot be
  changed.
- Pictures are visible only when signed in.
- A new client gets a picture after the first save.
- A failed save never loses the previous picture: new files are stored first, old ones removed last.
- Accepted files: JPG, PNG, WebP, up to 20 MB. Anything else gets a friendly Hebrew message.

## Not included

In-system picture search, recording consent, pictures in Excel export, pictures on other screens, a backup of
picture files (database backups do not include them).

## Approaches considered

1. **Prepare the pictures in the browser, store them in Supabase file storage (chosen).** No extra work for
   Cloudflare, which already hits its processing limit, and no running cost expected.
2. Prepare them on the server. Adds heavy processing on Cloudflare; not workable on the free plan.
3. Supabase automatic resizing. Needs a paid plan.

## Technical notes

- Private storage bucket `client-photos`, JPEG only, small file size limit. Access policies: staff may read,
  add and remove objects in this bucket.
- Files: `{client_id}/{token}-original.jpg`, `-thumb.jpg`, `-large.jpg`. Every save of new content uses a new
  token, so a stale copy is never shown.
- New columns on `clients`: path of the uncropped file, token of the two small files, and the crop rectangle
  (so re-crop opens where it was left). One migration file in `supabase/migrations/`.
- Resizing and cropping in the browser (canvas); crop control: `react-easy-crop` (new dependency).
- The browser uploads files and creates the short-lived viewing links itself, to keep server processing low.
  Thumbnails load as rows come into view.
- Browser rotation data from phone photos is respected.

## Release

DEV first, tested with clients whose names start with `XXX_`. Production needs the migration applied before the
code is released, and only with explicit approval.
