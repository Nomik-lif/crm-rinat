import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
import type { LinkedVoucher } from './client-list'
import type { VoucherExport } from './export'
import type { VoucherListRow } from './list'
import type { VoucherStatus } from './status'

export type VoucherRow = Database['public']['Tables']['vouchers']['Row']
export type VoucherVersionRow = Database['public']['Tables']['voucher_versions']['Row']

const PAGE = 1000

type VoucherWithVersions = VoucherRow & { voucher_versions: VoucherVersionRow[] }

/** Flattens a voucher and one of its versions into a list row. */
export function toListRow(v: VoucherRow, version: VoucherVersionRow, versionCount: number): VoucherListRow {
  return {
    id: v.id, voucher_number: v.voucher_number, status: v.status as VoucherStatus,
    version: version.version, version_count: versionCount,
    receiver_name: version.receiver_name, payer_name: version.payer_name, voucher_type: version.voucher_type,
    amount: version.amount, expiry_date: version.expiry_date, date_ordered: v.date_ordered,
    notes: version.notes, deleted_at: v.deleted_at, used_at: v.used_at,
  }
}

/**
 * Every voucher with every version, one row per version, read in pages because the API caps one response.
 * Archived vouchers are included (owners can read them); the list hides them unless asked.
 */
export async function listVoucherRows(): Promise<VoucherListRow[]> {
  const supabase = await createClient()
  const all: VoucherListRow[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('vouchers')
      .select('*, voucher_versions(*)')
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const v of data as VoucherWithVersions[]) {
      for (const version of v.voucher_versions) all.push(toListRow(v, version, v.voucher_versions.length))
    }
    if (data.length < PAGE) return all
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** One voucher with its versions, newest first; null for a malformed or unknown id. Archived ones are readable by owners. */
export async function getVoucher(id: string): Promise<{ voucher: VoucherRow; versions: VoucherVersionRow[] } | null> {
  if (!UUID.test(id)) return null
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('vouchers')
    .select('*, voucher_versions(*)')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) return null
  const { voucher_versions, ...voucher } = data as VoucherWithVersions
  return { voucher, versions: [...voucher_versions].sort((a, b) => b.version - a.version) }
}

/** The number the next new voucher would get (N.401 or higher). Suggestion only: the save assigns it again. */
export async function nextVoucherNumber(): Promise<string> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('next_voucher_number')
  if (error || !data) throw new Error(error?.message ?? 'no number')
  return data
}

/** The latest version of one voucher, as a list row. Used for the voucher a treatment is linked to. */
export async function getVoucherRow(id: string): Promise<VoucherListRow | null> {
  const found = await getVoucher(id)
  if (!found || !found.versions[0]) return null
  return toListRow(found.voucher, found.versions[0], found.versions.length)
}

/** The latest version of every voucher with its client links, read in pages. Archived ones are included. */
export async function listLinkedVouchers(): Promise<LinkedVoucher[]> {
  const supabase = await createClient()
  const all: LinkedVoucher[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('vouchers').select('*, voucher_versions(*)').order('id').range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const v of data as VoucherWithVersions[]) {
      const latest = [...v.voucher_versions].sort((a, b) => b.version - a.version)[0]
      if (!latest) continue
      all.push({
        ...toListRow(v, latest, v.voucher_versions.length),
        receiver_client_id: latest.receiver_client_id, payer_client_id: latest.payer_client_id, redeemed_client_id: v.redeemed_client_id,
      })
    }
    if (data.length < PAGE) return all
  }
}

/** The latest version of every voucher with what the Excel export needs. Read in pages. */
export async function listExportVouchers(): Promise<VoucherExport[]> {
  const supabase = await createClient()
  const all: VoucherExport[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('vouchers')
      .select('*, voucher_versions(*)')
      .is('deleted_at', null)
      .order('date_ordered', { ascending: false, nullsFirst: false })
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    for (const v of data as VoucherWithVersions[]) {
      const latest = [...v.voucher_versions].sort((a, b) => b.version - a.version)[0]
      if (!latest) continue
      all.push({ ...toListRow(v, latest, v.voucher_versions.length), content: latest.content, pdf_url: latest.pdf_url, jpg_url: latest.jpg_url })
    }
    if (data.length < PAGE) return all
  }
}
