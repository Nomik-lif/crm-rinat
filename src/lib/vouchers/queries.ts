import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'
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
