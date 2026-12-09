import { normalizeVoucherNumber } from './id'
import type { VoucherStatus } from './status'

/** One raw row of the legacy Google Sheet: which tab, the sheet row number, and the cell texts. */
export type LegacyRow = { tab: 'manual' | 'form'; row: number; cells: string[] }

export type ParsedLegacyVoucher = {
  voucher_number: string
  /** Identity of the sheet row, e.g. "manual:12" or "form:7"; makes the import safe to repeat. */
  legacy_ref: string
  status: VoucherStatus
  date_ordered: string | null
  used_at: string | null
  receiver_name: string | null
  payer_name: string | null
  voucher_type: string | null
  amount: number | null
  expiry_date: string | null
  content: string | null
  notes: string | null
  pdf_url: string | null
  jpg_url: string | null
  /** Set on a form row marked "(עותק מבוטל)": the voucher number it may be an earlier version of. */
  versionOf: string | null
  /** Things the user should look at (partial dates, copies, odd cells). */
  flags: string[]
  is_compensation: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

/** A real calendar date as YYYY-MM-DD, or null. */
function isoOrNull(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d))
  const ok = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
  return ok ? `${y}-${pad(m)}-${pad(d)}` : null
}

/**
 * Reads a sheet date. Handles d/m/yyyy and the form sheet's yyyy-m-d. A partly known date
 * ("?/4/2021", "4/2021") becomes the first of that month with a flag; junk becomes null with a flag.
 */
export function parseLegacyDate(input: string): { iso: string | null; flag: string | null } {
  const s = input.trim()
  if (!s) return { iso: null, flag: null }
  const bad = { iso: null, flag: `תאריך לא מובן: ${s}` }

  let m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s)
  if (m) {
    const iso = isoOrNull(Number(m[3]), Number(m[2]), Number(m[1]))
    return iso ? { iso, flag: null } : bad
  }
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)
  if (m) {
    const iso = isoOrNull(Number(m[1]), Number(m[2]), Number(m[3]))
    return iso ? { iso, flag: null } : bad
  }
  m = /^(?:\?|\d{1,2}\?)\/(\d{1,2})\/(\d{4})$/.exec(s) ?? /^(\d{1,2})\/(\d{4})$/.exec(s)
  if (m) {
    const iso = isoOrNull(Number(m[2]), Number(m[1]), 1)
    return iso ? { iso, flag: `תאריך חלקי (${s}), נלקח ה-1 בחודש` } : bad
  }
  return bad
}

const cell = (cells: string[], i: number) => (cells[i] ?? '').trim()
const text = (value: string) => value.trim() || null
const firstNonEmpty = (...values: string[]) => values.map((v) => v.trim()).find(Boolean) ?? ''

/** Amount cells hold plain numbers; anything else (e.g. "מיחזור שובר 304") is not an amount. */
function parseAmount(value: string, flags: string[]): number | null {
  const s = value.trim()
  if (!s) return null
  if (/^\d{1,7}(\.\d{1,2})?$/.test(s)) return Number(s)
  flags.push(`סכום לא מספרי: ${s}`)
  return null
}

function dateField(value: string, flags: string[]): string | null {
  const r = parseLegacyDate(value)
  if (r.flag) flags.push(r.flag)
  return r.iso
}

/**
 * A row of the manual tab: # | receiver | payer | from | expiry | paid | used | used date | amount | validity text | notes.
 * Returns null for a placeholder row that only has an ID.
 */
export function parseManualRow(r: LegacyRow): ParsedLegacyVoucher | null {
  const c = r.cells
  if (c.slice(1).every((x) => !x.trim())) return null
  const flags: string[] = []
  const validity = cell(c, 9)
  const usedFlag = cell(c, 6)
  let status: VoucherStatus = 'new'
  if (validity === 'נוצל' || (!validity && usedFlag === 'V')) status = 'used'
  else if (validity === '!לא שולם/בוטל') status = 'cancelled'
  // "!פג תוקף", "כן" and blank stay new: an outdated voucher is derived from its expiry date

  const paid = { V: 'שולם: כן', X: 'שולם: לא', '?': 'שולם: לא ידוע' }[cell(c, 5)]
  const note = cell(c, 10)
  const notes = [note, paid].filter(Boolean).join('; ')

  return {
    voucher_number: normalizeVoucherNumber(c[0] ?? ''),
    legacy_ref: `manual:${r.row}`,
    status,
    date_ordered: dateField(cell(c, 3), flags),
    used_at: dateField(cell(c, 7), flags),
    receiver_name: text(cell(c, 1)),
    payer_name: text(cell(c, 2)),
    voucher_type: null,
    amount: parseAmount(cell(c, 8), flags),
    expiry_date: dateField(cell(c, 4), flags),
    content: null,
    notes: notes || null,
    pdf_url: null,
    jpg_url: null,
    versionOf: null,
    flags,
    is_compensation: note.includes('פיצוי'),
  }
}

/**
 * A row of the form tab. Each answer appears twice (what was typed, then the cleaned copy used for the PDF),
 * so the cleaned copy is preferred. Columns: A number, B status, C used date, F order date, G/H receiver,
 * I/J dedication, K/L payer, M/N greeting, O/P voucher text, Q amount, R/S note, X/Y expiry, AB pdf, AC image.
 */
export function parseFormRow(r: LegacyRow): ParsedLegacyVoucher {
  const c = r.cells
  const flags: string[] = []
  const number = normalizeVoucherNumber(c[0] ?? '')
  const rawStatus = cell(c, 1)
  let status: VoucherStatus = 'new'
  let versionOf: string | null = null
  if (rawStatus === 'נוצל') status = 'used'
  else if (rawStatus === 'בוטל') status = 'cancelled'
  else if (rawStatus === '(עותק מבוטל)') {
    status = 'cancelled'
    versionOf = number
    flags.push('עותק מבוטל: ייתכן שזו גרסה קודמת של אותו שובר, וייתכן טיוטה שננטשה')
  } else if (rawStatus && rawStatus !== 'חדש' && rawStatus !== 'פג תוקף') flags.push(`סטטוס לא מוכר: ${rawStatus}`)

  const dedication = firstNonEmpty(cell(c, 9), cell(c, 8))
  const greeting = firstNonEmpty(cell(c, 13), cell(c, 12))
  const content = [dedication, greeting].filter((x, i, all) => x && all.indexOf(x) === i).join('\n')

  // The cleaned cell is preferred, but a stray number there (a shifted row) falls back to the typed text
  const cleanedType = cell(c, 15)
  let type = /^\d+$/.test(cleanedType) ? firstNonEmpty(cell(c, 14), cleanedType) : firstNonEmpty(cleanedType, cell(c, 14))
  if (/^\d+$/.test(type)) {
    flags.push(`טקסט השובר מספרי (${type}), לא יובא כסוג`)
    type = ''
  }
  const orderCell = cell(c, 5) || cell(c, 3).split(' ')[0]

  return {
    voucher_number: number,
    legacy_ref: `form:${r.row}`,
    status,
    date_ordered: dateField(orderCell, flags),
    used_at: dateField(cell(c, 2), flags),
    receiver_name: text(firstNonEmpty(cell(c, 7), cell(c, 6))),
    payer_name: text(firstNonEmpty(cell(c, 11), cell(c, 10))),
    voucher_type: text(type),
    amount: parseAmount(cell(c, 16), flags),
    expiry_date: dateField(firstNonEmpty(cell(c, 24), cell(c, 23)), flags),
    content: text(content),
    notes: text(firstNonEmpty(cell(c, 18), cell(c, 17))),
    pdf_url: text(cell(c, 27)),
    jpg_url: text(cell(c, 28)),
    versionOf,
    flags,
    is_compensation: false,
  }
}

/**
 * Pairs where one voucher's note names another voucher that exists in the data ("also issued as N.326"),
 * so the first is probably a duplicate of the second. Cancelled and used vouchers are not candidates.
 * These are suggestions: the import applies one only when the user confirmed it.
 */
export function findDuplicatePairs(all: ParsedLegacyVoucher[]): { kept: string; duplicate: string }[] {
  const known = new Set(all.map((v) => v.voucher_number))
  const pairs: { kept: string; duplicate: string }[] = []
  for (const v of all) {
    if (v.status !== 'new' || !v.notes) continue
    const re = /\bN\s*\.?\s*(\d{3})\b/gi
    let m: RegExpExecArray | null
    while ((m = re.exec(v.notes)) !== null) {
      const kept = `N.${m[1]}`
      if (kept !== v.voucher_number && known.has(kept) && !pairs.some((p) => p.duplicate === v.voucher_number && p.kept === kept)) {
        pairs.push({ kept, duplicate: v.voucher_number })
      }
    }
  }
  return pairs
}
