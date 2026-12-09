import { normalizePhone } from '@/lib/clients/search'
import { inScope, type Scope } from '@/lib/filters/scope'

export type TreatmentListRow = {
  id: string
  client_id: string
  treatment_date: string
  price: number | null
  payment_method: string | null
  notes: string | null
  deleted_at: string | null
  treatment_type_id: string | null
  type_name: string | null
  client_first_name: string
  client_last_name: string
  client_alternative_names: string[]
  client_phone: string | null
  client_phone2?: string | null
  /** True for rows brought in from the old records */
  imported?: boolean
  client_number: number
  client_deleted_at: string | null
  client_photo_token?: string | null
}

export type DateRange = 'all' | '7d' | '30d' | '31-90d'

export type TreatmentFilter = {
  q: string
  typeId: string
  payment: string
  range: DateRange
  archived: Scope
}

export const emptyTreatmentFilter: TreatmentFilter = {
  q: '', typeId: '', payment: '', range: 'all', archived: 'without',
}

/** How many rows the list shows at first, and how many each "show more" adds. */
export const PAGE_SIZE = 100

const DAY = 24 * 3_600_000
const fold = (value: string | null) => (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ')

/** True when either of the client's numbers contains these digits. */
const phoneMatches = (row: TreatmentListRow, digits: string) =>
  [row.client_phone, row.client_phone2 ?? null].some((p) => normalizePhone(p).includes(digits))

/** One search word matches a name, type, notes or (digits only, 3 or more) the phone. */
function wordMatches(row: TreatmentListRow, word: string): boolean {
  const last = fold(row.client_last_name)
  const firsts = [row.client_first_name, ...row.client_alternative_names].map(fold)
  if (firsts.some((first) => `${first} ${last}`.includes(word) || `${last} ${first}`.includes(word))) return true
  if (fold(row.type_name).includes(word) || fold(row.notes).includes(word)) return true
  if (!/^[\d+\-()]+$/.test(word)) return false
  const digits = normalizePhone(word)
  return digits.length >= 3 && phoneMatches(row, digits)
}

function inRange(date: number, range: DateRange, now: number): boolean {
  switch (range) {
    case 'all': return true
    case '7d': return date >= now - 7 * DAY
    case '30d': return date >= now - 30 * DAY
    case '31-90d': return date < now - 30 * DAY && date >= now - 90 * DAY
  }
}

/**
 * Applies search and filters in memory, so typed text never reaches a database query.
 * Archived treatments show only when the archive filter asks; a live treatment of an archived client always shows.
 * Phone numbers typed with spaces ("050 123 4567") work because the query is split on spaces and
 * the pieces are re-joined for the phone comparison.
 */
export function filterTreatments(all: TreatmentListRow[], f: TreatmentFilter, now: Date): TreatmentListRow[] {
  const query = fold(f.q)
  const words = query ? query.split(' ') : []
  const phoneQuery = normalizePhone(query)
  const nowMs = now.getTime()
  return all
    .filter((r) => inScope(r.deleted_at !== null, f.archived))
    .filter((r) => !f.typeId || r.treatment_type_id === f.typeId)
    .filter((r) => !f.payment || r.payment_method === f.payment)
    .filter((r) => inRange(Date.parse(r.treatment_date), f.range, nowMs))
    .filter((r) => {
      if (!words.length) return true
      if (/^[\d+\-() ]+$/.test(query) && phoneQuery.length >= 3 && phoneMatches(r, phoneQuery)) return true
      return words.every((w) => wordMatches(r, w))
    })
    .sort((a, b) => Date.parse(b.treatment_date) - Date.parse(a.treatment_date))
}
