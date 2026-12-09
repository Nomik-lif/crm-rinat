import { createClient } from '@/lib/supabase/server'
import { toListRow, type VoucherRow, type VoucherVersionRow } from '@/lib/vouchers/queries'
import { isTestClient } from '../dashboard/summary'
import type { ChatClient, ChatData, ChatVoucher } from './respond'

// Reads for the chatbot, with the signed-in user's permissions. Columns are listed on purpose:
// treatment summaries and notes and anything medical are never loaded.

const PAGE = 1000

async function pages<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const all: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await read(from, from + PAGE - 1)
    if (error || !data) throw new Error(error?.message ?? 'no data')
    all.push(...data)
    if (data.length < PAGE) return all
  }
}

type TreatmentJoin = {
  id: string; client_id: string; treatment_date: string; price: number | null; payment_method: string | null
  treatment_type_id: string | null; deleted_at: string | null; treatment_types: { name: string } | null
}

export async function loadChatData(): Promise<ChatData & { otherNames: string[] }> {
  const supabase = await createClient()
  const [clientRows, treatmentRows, voucherRows] = await Promise.all([
    pages((from, to) => supabase.from('clients')
      .select('id, first_name, last_name, alternative_names, phone, phone2, birth_daymonth, deleted_at, created_at, import_source')
      .order('client_number').range(from, to)),
    pages((from, to) => supabase.from('treatments')
      .select('id, client_id, treatment_date, price, payment_method, treatment_type_id, deleted_at, payer_name, treatment_types(name)')
      .order('id').range(from, to)),
    pages((from, to) => supabase.from('vouchers').select('*, voucher_versions(*)').order('id').range(from, to)),
  ])

  const clients: ChatClient[] = clientRows.map((c) => ({ ...c, has_questionnaire: false }))
  const testIds = new Set(clients.filter(isTestClient).map((c) => c.id))
  const typed = treatmentRows as unknown as (TreatmentJoin & { payer_name: string | null })[]

  const withVersions = voucherRows as unknown as (VoucherRow & { voucher_versions: VoucherVersionRow[] })[]
  const vouchers: ChatVoucher[] = []
  // People named only as text must be hidden from the model too, in old versions as well
  const otherNames = new Set<string>(typed.flatMap((t) => t.payer_name ?? []))
  for (const v of withVersions) {
    const versions = [...v.voucher_versions].sort((a, b) => b.version - a.version)
    for (const version of versions) {
      if (version.receiver_name) otherNames.add(version.receiver_name)
      if (version.payer_name) otherNames.add(version.payer_name)
    }
    const [latest] = versions
    if (!latest) continue
    vouchers.push({
      ...toListRow(v, latest, versions.length), notes: null,
      receiver_client_id: latest.receiver_client_id, payer_client_id: latest.payer_client_id,
      redeemed_client_id: v.redeemed_client_id,
    })
  }

  return {
    clients,
    vouchers,
    otherNames: Array.from(otherNames),
    treatments: typed.map((t) => ({
      id: t.id, client_id: t.client_id, client_name: '', notes: null, treatment_date: t.treatment_date,
      price: t.price, payment_method: t.payment_method, treatment_type_id: t.treatment_type_id,
      type_name: t.treatment_types?.name ?? null, deleted_at: t.deleted_at, client_is_test: testIds.has(t.client_id),
    })),
  }
}
