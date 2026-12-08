# Client Profile Pictures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add, crop, view, replace and remove a profile picture per client, shown on the client card and client list.

**Architecture:** The browser resizes and crops with canvas, uploads three JPEGs to a private Supabase Storage bucket and creates its own signed viewing links. Server actions only record paths on the `clients` row and delete old files.

**Tech Stack:** Next.js 14 App Router (edge), Supabase (Postgres + Storage), Tailwind RTL, Vitest, `react-easy-crop` (new).

**Spec:** `docs/superpowers/specs/2026-12-08-profile-pictures-design.md`

## Global Constraints

- Sizes: thumbnail 192x192, enlarged 500x500, uncropped longest side 600. JPEG quality 0.82. Never enlarge.
- Warning when the cropped side is under 200 px; saving stays allowed.
- Input: JPG, PNG, WebP, up to 20 MB.
- Old files are not kept (picture files only). Re-crop keeps the uncropped file.
- Pictures of archived clients cannot be changed.
- All user-facing text in Hebrew; TypeScript strict, no `any`; tsconfig target is es5 (no regex `u` flag).
- No `revalidatePath`, no `router.refresh()`; internal links use `@/components/ui/AppLink`.
- No image processing on the server. DEV only (`ggtdotmxseqoptnvwfpk`); never touch production.
- Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

1. A save that fails half way (upload or record update): the previous picture still shows; new files are cleaned up. (Task 3)
2. A phone photo with rotation data, or a very large one (48 MP on iPhone): upright, no blank canvas. Working copy is capped at 3000 px. (Task 4)
3. A transparent PNG: white background, not black. (Task 4)
4. Re-crop after rotating: opens with the same rotation and frame. (Tasks 1, 4)
5. Paste of non-picture content, or dropping a web picture that arrives as a link: friendly Hebrew message. (Tasks 2, 4)

---

### Task 1: Sizes, geometry and file names

**Files:** Create `src/lib/photos/geometry.ts`, `src/lib/photos/paths.ts`; Test `src/lib/photos/geometry.test.ts`, `src/lib/photos/paths.test.ts`

**Interfaces (Produces):**
- `PHOTO = { thumb: 192, large: 500, original: 600, working: 3000, warnBelow: 200, quality: 0.82, maxBytes: 20 * 1024 * 1024 }`
- `type CropArea = { x: number; y: number; width: number; height: number; rotation: 0 | 90 | 180 | 270 }` (x..height are percentages of the rotated picture)
- `fitWithin(width: number, height: number, longest: number): { width: number; height: number }`
- `outputSide(cropSide: number, target: number): number`
- `cropPixels(area: CropArea, rotatedWidth: number, rotatedHeight: number): { x: number; y: number; side: number }`
- `type PhotoRef = { originalPath: string; token: string }`
- `newToken(): string` (12 lowercase hex), `originalPath(clientId, token)`, `thumbPath(clientId, token)`, `largePath(clientId, token)`
- `isPathFor(clientId: string, ref: PhotoRef): boolean`
- `filesToRemove(clientId: string, previous: PhotoRef | null, next: PhotoRef | null): string[]`

- [ ] **Step 1: Write the failing tests**

```ts
expect(fitWithin(4000, 3000, 600)).toEqual({ width: 600, height: 450 })
expect(fitWithin(300, 200, 600)).toEqual({ width: 300, height: 200 })
expect(outputSide(1200, 500)).toBe(500)
expect(outputSide(150, 500)).toBe(150)
expect(cropPixels({ x: 25, y: 0, width: 50, height: 100, rotation: 0 }, 800, 400)).toEqual({ x: 200, y: 0, side: 400 })

const old = { originalPath: originalPath('c1', 'aaa'), token: 'aaa' }
// re-crop: the uncropped file stays
expect(filesToRemove('c1', old, { originalPath: old.originalPath, token: 'bbb' })).toEqual(['c1/aaa-thumb.jpg', 'c1/aaa-large.jpg'])
// new upload and remove: all three go
const all = ['c1/aaa-original.jpg', 'c1/aaa-thumb.jpg', 'c1/aaa-large.jpg']
expect(filesToRemove('c1', old, { originalPath: 'c1/bbb-original.jpg', token: 'bbb' }).sort()).toEqual([...all].sort())
expect(filesToRemove('c1', old, null).sort()).toEqual([...all].sort())
expect(filesToRemove('c1', null, old)).toEqual([])
expect(isPathFor('c1', { originalPath: 'c2/aaa-original.jpg', token: 'aaa' })).toBe(false)
expect(isPathFor('c1', { originalPath: 'c1/aaa-original.jpg', token: '../x' })).toBe(false)
```

Note: after a re-crop the original keeps its first token while thumb and large use the new one.

- [ ] **Step 2:** `npx vitest run src/lib/photos` — Expected: FAIL (modules missing)
- [ ] **Step 3:** Implement both modules
- [ ] **Step 4:** `npx vitest run src/lib/photos` — Expected: PASS
- [ ] **Step 5:** Commit `feat(photos): sizes, crop geometry and file names`

### Task 2: Accepted files and the Google search link

**Files:** Create `src/lib/photos/input.ts`; Test `src/lib/photos/input.test.ts`

**Interfaces (Produces):**
- `fileProblem(file: { type: string; size: number } | null): string | null`
- `googleImagesUrl(firstName: string, lastName: string): string`

- [ ] **Step 1: Write the failing tests**

```ts
expect(fileProblem({ type: 'image/jpeg', size: 1000 })).toBeNull()
expect(fileProblem({ type: 'image/heic', size: 1000 })).toBe('אפשר להעלות רק תמונות מסוג JPG, PNG או WebP')
expect(fileProblem({ type: 'image/png', size: 21 * 1024 * 1024 })).toBe('הקובץ גדול מדי (עד 20MB)')
expect(fileProblem(null)).toBe('לא נמצאה תמונה. אפשר להעתיק את התמונה עצמה (לא את הקישור) ולנסות שוב')
const url = new URL(googleImagesUrl(' Rinat ', 'Lifshits'))
expect(url.origin + url.pathname).toBe('https://www.google.com/search')
expect(url.searchParams.get('udm')).toBe('2')
expect(url.searchParams.get('q')).toBe('"Rinat Lifshits" OR ("Rinat" "Lifshits")')
// quotes inside a name must not break the query
expect(new URL(googleImagesUrl('דנה "דנוש"', 'לוי')).searchParams.get('q')).toBe('"דנה דנוש לוי" OR ("דנה דנוש" "לוי")')
```

- [ ] **Step 2:** run — Expected: FAIL
- [ ] **Step 3:** Implement
- [ ] **Step 4:** run — Expected: PASS
- [ ] **Step 5:** Commit `feat(photos): accepted files and search link`

### Task 3: Database, storage and server actions

**Files:** Create `supabase/migrations/20261208000003_client_photos.sql`, `src/lib/actions/client-photos.ts`; Modify `src/types/database.ts` (three columns on `clients`), `CLAUDE.md` (section 2: picture files are the one exception to soft delete); Test `src/lib/photos/migration.test.ts`

**Interfaces:**
- Consumes: Task 1 `CropArea`, `PhotoRef`, `isPathFor`, `filesToRemove`
- Produces: columns `photo_original_path TEXT`, `photo_token TEXT`, `photo_crop JSONB` (all null or all set)
- `setClientPhoto(clientId: string, ref: PhotoRef, crop: CropArea): Promise<ActionResult>`
- `removeClientPhoto(clientId: string): Promise<ActionResult>`

- [ ] **Step 1: Write the failing test** — the migration file contains `'client-photos'`, `false` (private), `'image/jpeg'`, policies `FOR SELECT`, `FOR INSERT`, `FOR DELETE` each with `is_staff()`, and no `FOR UPDATE`.
- [ ] **Step 2:** run — Expected: FAIL
- [ ] **Step 3: Write the migration**

```sql
ALTER TABLE clients
  ADD COLUMN photo_original_path TEXT,
  ADD COLUMN photo_token TEXT,
  ADD COLUMN photo_crop JSONB,
  ADD CONSTRAINT clients_photo_complete CHECK (num_nulls(photo_original_path, photo_token, photo_crop) IN (0, 3));

-- Storage requests do not run with the public search path
ALTER FUNCTION public.is_staff() SET search_path = public;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('client-photos', 'client-photos', false, 524288, ARRAY['image/jpeg']);

CREATE POLICY "staff: read client photos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'client-photos' AND public.is_staff());
CREATE POLICY "staff: add client photos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'client-photos' AND public.is_staff());
CREATE POLICY "staff: delete client photos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'client-photos' AND public.is_staff());
```

- [ ] **Step 4: Write the actions** (same session and error style as `src/lib/actions/clients.ts`)
  - set: reject unless signed in and `isPathFor`; read the current ref of a non-archived client; update the row (`deleted_at IS NULL`); only after success remove `filesToRemove(previous, next)`. A failed cleanup is logged, not shown. On `{ ok: false }` the caller removes the files it just uploaded.
  - remove: reject for an archived client; delete the files first and confirm the returned count; only then null the three columns. If deleting fails, the picture stays and a Hebrew message asks to retry.
- [ ] **Step 5:** Apply the migration to DEV only. Verify with SQL: columns exist, bucket is private, three policies, and an anonymous role sees no objects.
- [ ] **Step 6:** `npx vitest run && npx tsc --noEmit` — Expected: PASS
- [ ] **Step 7:** Commit `feat(photos): storage, columns and actions`

### Task 4: Picture preparation and the editor window

**Files:** Create `src/lib/photos/render.ts`, `src/components/clients/photo/PhotoEditor.tsx`; Modify `package.json`

**Interfaces:**
- Consumes: Tasks 1-3
- Produces:
  - `loadWorking(source: Blob, rotation: CropArea['rotation']): Promise<HTMLCanvasElement>` (EXIF respected, longest side at most `PHOTO.working`, white background)
  - `toJpeg(canvas: HTMLCanvasElement, region: { x: number; y: number; side: number } | null, longest: number): Promise<Blob>`
  - `<PhotoEditor clientId firstName lastName recrop={{ ref: PhotoRef, crop: CropArea } | null} onClose={() => void} />`

- [ ] **Step 1:** `npm install react-easy-crop`; confirm it accepts initial crop percentages.
- [ ] **Step 2:** Implement `render.ts`.
- [ ] **Step 3: Check it in a real browser** with a scratch page outside the repo, using generated pictures: 4000x3000 gives 600x450 / 500x500 / 192x192; a transparent PNG becomes white; a 100x100 input stays 100x100.
- [ ] **Step 4: Implement the editor.** Step one: choose file, drop, paste, "חיפוש בגוגל" (new tab, `rel="noopener noreferrer"`). Step two: square crop with zoom and a 90-degree rotate button, small-crop warning, save and cancel. Save: upload new files, call `setClientPhoto`, on failure remove the uploaded files; on success `router.push('/admin/clients/<id>?toast=photo_saved')`. Re-crop loads the stored uncropped file and uploads only thumb and large.
- [ ] **Step 5:** `npx tsc --noEmit` — Expected: PASS
- [ ] **Step 6:** Commit `feat(photos): add and crop window`

### Task 5: Client card and list

**Files:** Create `src/components/clients/photo/PhotoAvatar.tsx`, `src/lib/photos/usePhotoUrls.ts`; Modify `src/app/(admin)/admin/clients/[id]/page.tsx` (replace the placeholder), `src/components/clients/ClientList.tsx`, `src/lib/clients/queries.ts` and `search.ts` (`photo_token?: string | null`), `src/components/admin/Toast.tsx`, `src/components/clients/ClientForm.tsx` (replace the "coming soon" box with a hint that the picture is added on the card), `docs/PRD.md`

**Interfaces:**
- Consumes: Tasks 1-4
- Produces: `usePhotoUrls(paths: string[]): Record<string, string>` (one signed-link request per list; valid one hour)
- `<PhotoAvatar clientId firstName lastName photo={{ ref, crop } | null} readOnly={boolean} />`

- [ ] **Step 1:** Avatar: 56 px circle; empty opens the editor; filled opens a viewer (`max-width: min(500px, 90vw)`) with "חיתוך מחדש", "החלפה", "הסרה". Remove asks in a confirmation window. Archived client: view only.
- [ ] **Step 2:** List: 40 px circle per row, `loading="lazy"`, silhouette when none.
- [ ] **Step 3:** Toasts `photo_saved: 'התמונה נשמרה'`, `photo_removed: 'התמונה הוסרה'`.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit && npm run build` — Expected: PASS
- [ ] **Step 5:** Commit `feat(photos): picture on client card and list`

### Release (after the final review)

- [ ] Push, PR to `develop`, merge, confirm the DEV deploy and that `/` and `/login` answer 200.
- [ ] Hand over a test list for an `XXX_` client on phone and computer: add by file, camera, drag, paste, search button; crop, rotate, re-crop; replace; remove; archive and restore; list thumbnails. Signed-in behaviour is verified only by this test.
