'use server'

import { createClient } from '@/lib/supabase/server'
import type { XlsxCell } from '@/lib/export/xlsx'
import { voucherRows } from '@/lib/vouchers/export'
import { listExportVouchers } from '@/lib/vouchers/queries'
import { normalizeVoucherNumber } from '@/lib/vouchers/id'
import { statusChange } from '@/lib/vouchers/redemption'
import { getVoucher, type VoucherVersionRow } from '@/lib/vouchers/queries'
import type { VoucherStatus } from '@/lib/vouchers/status'
import { parseVoucherForm, type VoucherData, type VoucherFormValues } from '@/lib/vouchers/validation'

/** Like the shared ActionResult, plus the id of an existing voucher when the typed number is taken. */
export type VoucherActionResult =
  | { ok: true; id: string }
  | { ok: false; message: string; errors?: Record<string, string>; existingId?: string }

const failed: VoucherActionResult = { ok: false, message: 'השמירה לא הצליחה. נסי שוב בעוד רגע.' }
const invalid = 'יש לתקן את השדות המסומנים'
const UNIQUE_VIOLATION = '23505'

// No revalidatePath (500 on Cloudflare): the browser navigates and reads fresh (see next.config.js).

async function session() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, user }
}

type Supabase = Awaited<ReturnType<typeof createClient>>

/** The version columns of a form, ready to insert. */
function versionColumns(d: VoucherData) {
  return {
    receiver_name: d.receiver_name, receiver_client_id: d.receiver_client_id,
    payer_name: d.payer_name, payer_client_id: d.payer_client_id,
    voucher_type: d.voucher_type, treatment_type_id: d.treatment_type_id,
    amount: d.amount, expiry_date: d.expiry_date, content: d.content, notes: d.notes,
    pdf_url: d.pdf_url, jpg_url: d.jpg_url,
  }
}

/** True when saving would add a version identical to the latest one (only the status or date changed). */
function sameContent(latest: VoucherVersionRow | undefined, columns: ReturnType<typeof versionColumns>): boolean {
  return !!latest && (Object.keys(columns) as (keyof typeof columns)[]).every((key) => (latest[key] ?? null) === (columns[key] ?? null))
}

async function nextNumber(supabase: Supabase): Promise<string | null> {
  const { data, error } = await supabase.rpc('next_voucher_number')
  return error || !data ? null : data
}

/**
 * Creates a voucher and its version 1. A blank number gets the next free one (retrying once if someone
 * else took it a moment earlier). A typed number that already exists is refused with the existing
 * voucher's id, so the form can offer "add a new version" instead of a second voucher.
 */
export async function createVoucher(values: VoucherFormValues, suggested?: string): Promise<VoucherActionResult> {
  const parsed = parseVoucherForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  // A duplicate needs the number of the voucher it copies, which the card's own button asks for
  if (parsed.data.status === 'duplicate') return { ok: false, message: invalid, errors: { status: 'סימון ככפול נעשה מכרטיס השובר' } }
  const { supabase, user } = await session()
  if (!user) return failed

  // The form pre-fills the next number; leaving it untouched counts as "auto", so a clash retries with the next one
  const auto = parsed.data.voucher_number === '' || parsed.data.voucher_number === suggested
  let id: string | null = null
  for (let attempt = 0; attempt < 3 && !id; attempt++) {
    const number = auto ? await nextNumber(supabase) : parsed.data.voucher_number
    if (!number) return failed
    const { data, error } = await supabase
      .from('vouchers')
      .insert({
        voucher_number: number, date_ordered: parsed.data.date_ordered, source: 'crm', created_by: user.id,
        status: parsed.data.status, used_at: parsed.data.used_on ? `${parsed.data.used_on}T12:00:00Z` : null,
      })
      .select('id')
      .single()
    if (!error) {
      id = data.id
    } else if (error.code === UNIQUE_VIOLATION && !auto) {
      const { data: existing } = await supabase.from('vouchers').select('id').eq('voucher_number', number).maybeSingle()
      return { ok: false, message: 'המספר כבר קיים', errors: { voucher_number: 'המספר כבר קיים' }, existingId: existing?.id }
    } else if (error.code !== UNIQUE_VIOLATION) {
      return failed
    }
  }
  if (!id) return failed

  const { error } = await supabase
    .from('voucher_versions')
    .insert({ voucher_id: id, version: 1, created_by: user.id, ...versionColumns(parsed.data) })
  if (error) {
    // Never leave a voucher without content: archive the empty shell (nothing is deleted)
    await supabase.from('vouchers').update({ deleted_at: new Date().toISOString(), deleted_by: user.id, deletion_reason: 'השמירה נכשלה' }).eq('id', id)
    return failed
  }
  return { ok: true, id }
}

/**
 * Saves the update form of an existing, not archived voucher. A change of content adds the next version
 * (older ones are never touched); status and redemption date live on the voucher itself.
 */
export async function createVoucherVersion(voucherId: string, values: VoucherFormValues): Promise<VoucherActionResult> {
  const parsed = parseVoucherForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  const { supabase, user } = await session()
  if (!user) return failed

  for (let attempt = 0; attempt < 2; attempt++) {
    const current = await getVoucher(voucherId)
    if (!current) return failed
    if (current.voucher.deleted_at) return { ok: false, message: 'השובר בארכיון' }
    const status = current.voucher.status as VoucherStatus
    const change = statusChange({ status, used_at: current.voucher.used_at }, parsed.data)
    if (change && parsed.data.status === 'duplicate') {
      return { ok: false, message: invalid, errors: { status: 'סימון ככפול נעשה מכרטיס השובר' } }
    }
    const columns = versionColumns(parsed.data)
    let error: { code: string } | null = null
    if (!sameContent(current.versions[0], columns)) {
      const next = (current.versions[0]?.version ?? 0) + 1
      ;({ error } = await supabase.from('voucher_versions').insert({ voucher_id: voucherId, version: next, created_by: user.id, ...columns }))
    }
    if (!error) {
      if (!change) return { ok: true, id: voucherId }
      // Only while the status is still what was read, so two people cannot cross over
      const { data, error: failure } = await supabase
        .from('vouchers').update(change.patch).eq('id', voucherId).eq('status', status).is('deleted_at', null).select('id')
      if (failure || !data.length) return gone
      if (change.unlinkTreatment) await supabase.from('treatments').update({ voucher_id: null }).eq('voucher_id', voucherId)
      return { ok: true, id: voucherId }
    }
    // Two people adding a version at once: read again and take the next number
    if (error.code !== UNIQUE_VIOLATION) return failed
  }
  return failed
}

const gone: VoucherActionResult = { ok: false, message: 'השובר לא נמצא או שהסטטוס שלו השתנה. רענני את הדף.' }

/** Reads the voucher a status action works on; null when it is missing, archived or the id is malformed. */
async function liveVoucher(id: string) {
  const found = await getVoucher(id)
  return found && !found.voucher.deleted_at ? found.voucher : null
}

/**
 * Cancels a new voucher ('cancelled'), or returns a used, cancelled or duplicate one to new ('new').
 * Leaving "used" clears the redemption and the treatment's link to the voucher, so the voucher can be
 * used again and the treatment can pick a voucher again. Who did it and when is kept by the audit log.
 * The update only applies while the status is still what was read, so two people cannot cross over.
 */
export async function setVoucherStatus(id: string, status: 'cancelled' | 'new'): Promise<VoucherActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const voucher = await liveVoucher(id)
  if (!voucher) return gone

  if (status === 'cancelled') {
    if (voucher.status !== 'new') return { ok: false, message: 'אפשר לבטל רק שובר חדש. אם השובר נוצל, החזירי אותו קודם לחדש.' }
  } else if (voucher.status === 'new') {
    return { ok: false, message: 'השובר כבר זמין' }
  }

  const patch = status === 'cancelled'
    ? { status: 'cancelled' as const }
    : { status: 'new' as const, used_at: null, treatment_id: null, redeemed_client_id: null, duplicate_of: null }
  const { data, error } = await supabase
    .from('vouchers').update(patch).eq('id', id).eq('status', voucher.status).is('deleted_at', null).select('id')
  if (error || !data.length) return gone

  if (voucher.status === 'used') {
    await supabase.from('treatments').update({ voucher_id: null }).eq('voucher_id', id)
  }
  return { ok: true, id }
}

/** Marks a voucher as a duplicate of another one, found by its number. */
export async function markDuplicate(id: string, keptNumber: string): Promise<VoucherActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const voucher = await liveVoucher(id)
  if (!voucher) return gone
  if (voucher.status !== 'new' && voucher.status !== 'cancelled') {
    return { ok: false, message: 'אפשר לסמן ככפול רק שובר חדש או מבוטל' }
  }
  const wanted = normalizeVoucherNumber(keptNumber)
  const { data: kept } = await supabase.from('vouchers').select('id').eq('voucher_number', wanted).is('deleted_at', null).maybeSingle()
  if (!kept) return { ok: false, message: `לא נמצא שובר עם המספר ${wanted || '(ריק)'}` }
  if (kept.id === id) return { ok: false, message: 'שובר לא יכול להיות כפול של עצמו' }

  const { data, error } = await supabase
    .from('vouchers').update({ status: 'duplicate', duplicate_of: kept.id }).eq('id', id).eq('status', voucher.status).is('deleted_at', null).select('id')
  return error || !data.length ? gone : { ok: true, id }
}

/** Soft delete only: the voucher and all its versions stay. */
export async function archiveVoucher(id: string, reason: string): Promise<VoucherActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const { data, error } = await supabase
    .from('vouchers')
    .update({ deleted_at: new Date().toISOString(), deleted_by: user.id, deletion_reason: reason.trim() || null })
    .eq('id', id).is('deleted_at', null).select('id')
  return error || !data.length ? gone : { ok: true, id }
}

export async function restoreVoucher(id: string): Promise<VoucherActionResult> {
  const { supabase, user } = await session()
  if (!user) return failed
  const { data, error } = await supabase
    .from('vouchers')
    .update({ deleted_at: null, deleted_by: null, deletion_reason: null })
    .eq('id', id).not('deleted_at', 'is', null).select('id')
  return error || !data.length ? gone : { ok: true, id }
}

/** Rows for the Excel export: signed-in staff only; the file itself is built in the browser. */
export async function exportVoucherRows(): Promise<{ ok: true; rows: XlsxCell[][] } | { ok: false }> {
  const { user } = await session()
  if (!user) return { ok: false }
  return { ok: true, rows: voucherRows(await listExportVouchers(), new Date()) }
}
