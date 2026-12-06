'use server'

import type { ActionResult } from '@/lib/actions/clients'
import { getClient } from '@/lib/clients/queries'
import { createClient } from '@/lib/supabase/server'
import { getTreatment } from '@/lib/treatments/queries'
import { addBlockReason } from '@/lib/treatments/rules'
import { parseTreatmentForm, toUpdate, type TreatmentFormValues } from '@/lib/treatments/validation'

const failed: ActionResult = { ok: false, message: 'השמירה לא הצליחה. נסי שוב בעוד רגע.' }
const invalid = 'יש לתקן את השדות המסומנים'
const inactiveType: ActionResult = { ok: false, message: 'סוג הטיפול כבר לא פעיל, בחרי אחר' }
const archivedClient: ActionResult = { ok: false, message: 'הלקוחה בארכיון' }

// No revalidatePath (500 on Cloudflare): the browser calls router.refresh().
// ok.id is the client id, which is where the browser goes next.

async function session() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

async function isActiveType(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const { data } = await supabase.from('treatment_types').select('is_active').eq('id', id).maybeSingle()
  return data?.is_active === true
}

export async function createTreatment(clientId: string, values: TreatmentFormValues): Promise<ActionResult> {
  const parsed = parseTreatmentForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  const { supabase, user } = await session()
  if (!user) return failed

  // Checked again here: the client or type may have changed while the form was open
  const client = await getClient(clientId)
  if (!client) return failed
  const blocked = addBlockReason(client)
  if (blocked) return { ok: false, message: blocked }
  if (!(await isActiveType(supabase, parsed.data.treatment_type_id))) return inactiveType

  const { error } = await supabase.from('treatments').insert({ ...parsed.data, client_id: client.id })
  return error ? failed : { ok: true, id: client.id }
}

export async function updateTreatment(clientId: string, id: string, values: TreatmentFormValues): Promise<ActionResult> {
  const parsed = parseTreatmentForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  const { supabase, user } = await session()
  if (!user) return failed

  const [client, current] = await Promise.all([getClient(clientId), getTreatment(clientId, id)])
  if (!client || !current) return failed
  if (client.deleted_at) return archivedClient
  if (current.deleted_at) return { ok: false, message: 'הטיפול בארכיון' }
  const typeId = parsed.data.treatment_type_id
  if (typeId !== current.treatment_type_id && !(await isActiveType(supabase, typeId))) return inactiveType

  const { data, error } = await supabase
    .from('treatments')
    .update(toUpdate(parsed.data, current.is_locked))
    .eq('id', id)
    .eq('client_id', clientId)
    .is('deleted_at', null)
    .select('id')
  return error || !data.length ? failed : { ok: true, id: clientId }
}

/** Soft delete only: the row stays and records who archived it and why. */
export async function archiveTreatment(clientId: string, id: string, reason: string): Promise<ActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const client = await getClient(clientId)
  if (!client) return failed
  if (client.deleted_at) return archivedClient

  const { data, error } = await supabase
    .from('treatments')
    .update({ deleted_at: new Date().toISOString(), deleted_by: user.id, deletion_reason: reason.trim() || null })
    .eq('id', id)
    .eq('client_id', clientId)
    .is('deleted_at', null)
    .select('id')
  return error || !data.length ? failed : { ok: true, id: clientId }
}

export async function restoreTreatment(clientId: string, id: string): Promise<ActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const client = await getClient(clientId)
  if (!client) return failed
  if (client.deleted_at) return archivedClient

  const { data, error } = await supabase
    .from('treatments')
    .update({ deleted_at: null, deleted_by: null, deletion_reason: null })
    .eq('id', id)
    .eq('client_id', clientId)
    .not('deleted_at', 'is', null)
    .select('id')
  return error || !data.length ? failed : { ok: true, id: clientId }
}
