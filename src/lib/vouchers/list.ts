import { normalizeVoucherNumber } from './id'
import { effectiveStatus, type EffectiveStatus, type VoucherStatus } from './status'

/** One row per voucher version; `id` is the voucher's id, shared by all of its versions. */
export type VoucherListRow = {
  id: string
  voucher_number: string
  status: VoucherStatus
  version: number
  version_count: number
  receiver_name: string | null
  payer_name: string | null
  voucher_type: string | null
  amount: number | null
  expiry_date: string | null
  date_ordered: string | null
  notes: string | null
  deleted_at: string | null
  used_at: string | null
}

export type VoucherFilter = {
  q: string
  status: '' | EffectiveStatus
  includeOldVersions: boolean
  includeArchived: boolean
  includeExpired: boolean
}

export const emptyVoucherFilter: VoucherFilter = { q: '', status: '', includeOldVersions: false, includeArchived: false, includeExpired: false }

/** How many rows the list shows at first, and how many each "show more" adds. */
export const PAGE_SIZE = 100

const fold = (value: string | null) => (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')

/** One search word matches the number (any spelling, only if it has digits), receiver, payer, type or notes. */
function wordMatches(row: VoucherListRow, word: string): boolean {
  // A bare "n" or "n." would match every number, so the number is only compared when the word has a digit
  if (/\d/.test(word) && fold(row.voucher_number).includes(fold(normalizeVoucherNumber(word)))) return true
  return [row.receiver_name, row.payer_name, row.voucher_type, row.notes].some((field) => fold(field).includes(word))
}

/**
 * Applies search and filters in memory, so typed text never reaches a database query.
 * Rows come one per version; unless old versions are requested only the highest version of each voucher stays.
 * Newest order date first, vouchers without a date last.
 */
export function filterVouchers(all: VoucherListRow[], f: VoucherFilter, now: Date): VoucherListRow[] {
  // "N 303" and "n. 303" are one number, not the words "n" and "303"
  const query = fold(f.q).replace(/\bn\s*\.?\s+(?=\d)/g, 'n.')
  const words = query ? query.split(' ') : []
  const latest = new Map<string, number>()
  for (const r of all) latest.set(r.id, Math.max(latest.get(r.id) ?? 0, r.version))

  return all
    .filter((r) => (r.deleted_at ? f.includeArchived : true))
    .filter((r) => f.includeOldVersions || r.version === latest.get(r.id))
    .filter((r) => !f.status || effectiveStatus(r.status, r.expiry_date, now) === f.status)
    // Expired vouchers are hidden unless asked for, or unless the status filter is explicitly "expired"
    .filter((r) => f.includeExpired || f.status === 'outdated' || effectiveStatus(r.status, r.expiry_date, now) !== 'outdated')
    .filter((r) => words.every((w) => wordMatches(r, w)))
    .sort((a, b) => {
      if (a.date_ordered !== b.date_ordered) {
        if (!a.date_ordered) return 1
        if (!b.date_ordered) return -1
        return b.date_ordered.localeCompare(a.date_ordered)
      }
      return b.voucher_number.localeCompare(a.voucher_number, 'en', { numeric: true }) || b.version - a.version
    })
}
