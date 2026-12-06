'use server'

import { createClient } from '@/lib/supabase/server'
import { getVoucher } from '@/lib/vouchers/queries'
import { parseVoucherForm, type VoucherData, type VoucherFormValues } from '@/lib/vouchers/validation'

/** Like the shared ActionResult, plus the id of an existing voucher when the typed number is taken. */
export type VoucherActionResult =
  | { ok: true; id: string }
  | { ok: false; message: string; errors?: Record<string, string>; existingId?: string }

const failed: VoucherActionResult = { ok: false, message: 'השמירה לא הצליחה. נסי שוב בעוד רגע.' }
const invalid = 'יש לתקן את השדות המסומנים'
const UNIQUE_VIOLATION = '23505'

// No revalidatePath (500 on Cloudflare): the browser calls router.refresh().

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

async function nextNumber(supabase: Supabase): Promise<string | null> {
  const { data, error } = await supabase.rpc('next_voucher_number')
  return error || !data ? null : data
}

/**
 * Creates a voucher and its version 1. A blank number gets the next free one (retrying once if someone
 * else took it a moment earlier). A typed number that already exists is refused with the existing
 * voucher's id, so the form can offer "add a new version" instead of a second voucher.
 */
export async function createVoucher(values: VoucherFormValues): Promise<VoucherActionResult> {
  const parsed = parseVoucherForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  const { supabase, user } = await session()
  if (!user) return failed

  const auto = parsed.data.voucher_number === ''
  let id: string | null = null
  for (let attempt = 0; attempt < 2 && !id; attempt++) {
    const number = auto ? await nextNumber(supabase) : parsed.data.voucher_number
    if (!number) return failed
    const { data, error } = await supabase
      .from('vouchers')
      .insert({ voucher_number: number, date_ordered: parsed.data.date_ordered, source: 'crm', created_by: user.id })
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

/** Adds the next version to an existing, not archived voucher. Older versions are never touched. */
export async function createVoucherVersion(voucherId: string, values: VoucherFormValues): Promise<VoucherActionResult> {
  const parsed = parseVoucherForm(values)
  if (!parsed.ok) return { ok: false, message: invalid, errors: parsed.errors }
  const { supabase, user } = await session()
  if (!user) return failed

  for (let attempt = 0; attempt < 2; attempt++) {
    const current = await getVoucher(voucherId)
    if (!current) return failed
    if (current.voucher.deleted_at) return { ok: false, message: 'השובר בארכיון' }
    const next = (current.versions[0]?.version ?? 0) + 1
    const { error } = await supabase
      .from('voucher_versions')
      .insert({ voucher_id: voucherId, version: next, created_by: user.id, ...versionColumns(parsed.data) })
    if (!error) return { ok: true, id: voucherId }
    // Two people adding a version at once: read again and take the next number
    if (error.code !== UNIQUE_VIOLATION) return failed
  }
  return failed
}
