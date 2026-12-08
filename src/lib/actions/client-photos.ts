'use server'

import type { ActionResult } from '@/lib/actions/clients'
import type { CropArea } from '@/lib/photos/geometry'
import { filesToRemove, isPathFor, originalPath, PHOTO_BUCKET, type PhotoRef } from '@/lib/photos/paths'
import { createClient } from '@/lib/supabase/server'

const failed: ActionResult = { ok: false, message: 'שמירת התמונה לא הצליחה. נסי שוב בעוד רגע.' }
const notRemoved: ActionResult = { ok: false, message: 'הסרת התמונה לא הצליחה. נסי שוב בעוד רגע.' }
const gone: ActionResult = { ok: false, message: 'הלקוחה לא נמצאה או שהועברה לארכיון' }
const changed: ActionResult = { ok: false, message: 'התמונה שונתה בחלון אחר. רענני את הדף ונסי שוב.' }

/** The signed-in client and the current picture of a client that is not archived (undefined: no such client). */
async function current(clientId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, user, photo: undefined }
  const { data } = await supabase
    .from('clients')
    .select('photo_original_path, photo_token')
    .eq('id', clientId)
    .is('deleted_at', null)
    .maybeSingle()
  const photo: PhotoRef | null | undefined = !data
    ? undefined
    : data.photo_original_path && data.photo_token
      ? { originalPath: data.photo_original_path, token: data.photo_token }
      : null
  return { supabase, user, photo }
}

/**
 * Records files the browser has already uploaded, then deletes the ones they replace. The order matters:
 * until the record is updated the previous picture stays whole. On a failure the browser removes its uploads.
 */
export async function setClientPhoto(clientId: string, ref: PhotoRef, crop: CropArea): Promise<ActionResult> {
  if (!isPathFor(clientId, ref)) return failed
  const { supabase, user, photo } = await current(clientId)
  if (!user) return failed
  if (photo === undefined) return gone
  // A re-crop must be of the current picture: its uncropped file is deleted once another one replaces it
  const isNewUpload = ref.originalPath === originalPath(clientId, ref.token)
  if (!isNewUpload && ref.originalPath !== photo?.originalPath) return changed

  const update = supabase
    .from('clients')
    .update({
      photo_original_path: ref.originalPath,
      photo_token: ref.token,
      photo_crop: { x: crop.x, y: crop.y, width: crop.width, height: crop.height, rotation: crop.rotation },
    })
    .eq('id', clientId)
    .is('deleted_at', null)
  // Only over the picture read above, so two saves at once cannot both succeed
  const { data, error } = await (photo ? update.eq('photo_token', photo.token) : update.is('photo_token', null)).select('id')
  if (error || !data.length) return failed

  const old = filesToRemove(clientId, photo, ref)
  if (old.length) {
    const { error: cleanup } = await supabase.storage.from(PHOTO_BUCKET).remove(old)
    // The new picture is saved; a leftover file is not worth an error on screen
    if (cleanup) console.error('old picture files not removed', cleanup)
  }
  return { ok: true, id: clientId }
}

/** Deletes every picture file of the client for good, and only once they are gone clears the record. */
export async function removeClientPhoto(clientId: string): Promise<ActionResult> {
  const { supabase, user, photo } = await current(clientId)
  if (!user) return notRemoved
  if (photo === undefined) return gone

  // The whole folder, so leftovers of an interrupted save are deleted too
  const bucket = supabase.storage.from(PHOTO_BUCKET)
  const { data: stored, error: listError } = await bucket.list(clientId, { limit: 1000 })
  if (listError) return notRemoved
  if (stored.length) {
    const { error } = await bucket.remove(stored.map((file) => `${clientId}/${file.name}`))
    // A refused delete reports no error, so check that nothing is left
    const { data: left, error: checkError } = await bucket.list(clientId, { limit: 1000 })
    if (error || checkError || left.length) return notRemoved
  }

  const { data, error } = await supabase
    .from('clients')
    .update({ photo_original_path: null, photo_token: null, photo_crop: null })
    .eq('id', clientId)
    .is('deleted_at', null)
    .select('id')
  return error || !data.length ? notRemoved : { ok: true, id: clientId }
}
