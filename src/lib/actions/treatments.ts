'use server'

import type { ActionResult } from '@/lib/actions/clients'
import { getClient } from '@/lib/clients/queries'
import { createClient } from '@/lib/supabase/server'
import type { XlsxCell } from '@/lib/export/xlsx'
import { treatmentRows } from '@/lib/treatments/export'
import { listExportTreatments } from '@/lib/treatments/queries'
import { getTreatment } from '@/lib/treatments/queries'
import { addBlockReason } from '@/lib/treatments/rules'
import { parseTreatmentForm, toUpdate, type TreatmentFormValues } from '@/lib/treatments/validation'

const failed: ActionResult = { ok: false, message: 'השמירה לא הצליחה. נסי שוב בעוד רגע.' }
const invalid = 'יש לתקן את השדות המסומנים'
const inactiveType: ActionResult = { ok: false, message: 'סוג הטיפול כבר לא פעיל, בחרי אחר' }
const archivedClient: ActionResult = { ok: false, message: 'הלקוחה בארכיון' }

// No revalidatePath (500 on Cloudflare): the browser navigates and reads fresh (see next.config.js).
// ok.id is the client id, which is where the browser goes next.

async function session() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

type Supabase = Awaited<ReturnType<typeof createClient>>

/** Like ActionResult; `notice` is set when the treatment was saved but its voucher could not be marked used. */
export type TreatmentActionResult = ActionResult | { ok: true; id: string; notice: 'voucher_not_claimed' }

async function isActiveType(supabase: Supabase, id: string) {
  const { data } = await supabase.from('treatment_types').select('is_active').eq('id', id).maybeSingle()
  return data?.is_active === true
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Marks the chosen voucher as used by a treatment that is already saved. The database function locks the
 * voucher and only succeeds while it is still new, so two treatments can never use the same voucher.
 * Returns false when the voucher was not claimed; the treatment is never undone because of it.
 */
async function claimVoucher(supabase: Supabase, voucherId: string, treatmentId: string, clientId: string, usedAt: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('claim_voucher', {
    p_voucher_id: voucherId, p_treatment_id: treatmentId, p_client_id: clientId, p_used_at: usedAt,
  })
  return !error && data === true
}

export async function createTreatment(clientId: string, values: TreatmentFormValues): Promise<TreatmentActionResult> {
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

  const { data: created, error } = await supabase
    .from('treatments').insert({ ...parsed.data, client_id: client.id }).select('id').single()
  if (error) return failed

  // The treatment is saved first; the voucher is claimed second and never rolls the treatment back
  if (parsed.data.payment_method === 'voucher' && UUID.test(values.voucher_id)) {
    const claimed = await claimVoucher(supabase, values.voucher_id, created.id, client.id, parsed.data.treatment_date)
    if (!claimed) return { ok: true, id: client.id, notice: 'voucher_not_claimed' }
  }
  return { ok: true, id: client.id }
}

export async function updateTreatment(clientId: string, id: string, values: TreatmentFormValues): Promise<TreatmentActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed

  const [client, current] = await Promise.all([getClient(clientId), getTreatment(clientId, id)])
  if (!client || !current) return failed
  // Which fields are required depends on where the stored treatment came from, never on the form
  const parsed = parseTreatmentForm(values, { imported: current.import_source !== null })
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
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
  if (error || !data.length) return failed

  // A voucher can be chosen once, while the treatment has none; later changes of payment leave it alone
  const payment = current.is_locked ? current.payment_method : parsed.data.payment_method
  if (!current.voucher_id && payment === 'voucher' && UUID.test(values.voucher_id)) {
    const claimed = await claimVoucher(supabase, values.voucher_id, id, clientId, parsed.data.treatment_date)
    if (!claimed) return { ok: true, id: clientId, notice: 'voucher_not_claimed' }
  }
  return { ok: true, id: clientId }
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

/** Rows for the Excel export: signed-in staff only; the file itself is built in the browser. */
export async function exportTreatmentRows(): Promise<{ ok: true; rows: XlsxCell[][] } | { ok: false }> {
  const { user } = await session()
  if (!user) return { ok: false }
  return { ok: true, rows: treatmentRows(await listExportTreatments()) }
}
