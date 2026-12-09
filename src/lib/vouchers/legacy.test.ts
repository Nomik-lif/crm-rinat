import { describe, expect, it } from 'vitest'
import {
  findDuplicatePairs, parseFormRow, parseLegacyDate, parseManualRow, type LegacyRow, type ParsedLegacyVoucher,
} from './legacy'

const manual = (cells: string[], row = 3): LegacyRow => ({ tab: 'manual', row, cells })
const form = (cells: string[], row = 2): LegacyRow => ({ tab: 'form', row, cells })

// A form row is wide; build one with only the columns the importer reads
function formCells(over: Record<number, string>): string[] {
  const cells = Array.from({ length: 29 }, () => '')
  for (const [i, v] of Object.entries(over)) cells[Number(i)] = v
  return cells
}

describe('parseLegacyDate', () => {
  it('reads d/m/yyyy', () => {
    expect(parseLegacyDate('3/7/2016')).toEqual({ iso: '2016-07-03', flag: null })
  })
  it('reads the form sheet yyyy-m-d', () => {
    expect(parseLegacyDate('2026-2-4')).toEqual({ iso: '2026-02-04', flag: null })
  })
  it.each(['?/4/2021', '4/2021'])('takes the first of the month for %j and flags it', (s) => {
    const r = parseLegacyDate(s)
    expect(r.iso).toBe('2021-04-01')
    expect(r.flag).toBeTruthy()
  })
  it('returns null without a flag for an empty cell', () => {
    expect(parseLegacyDate('')).toEqual({ iso: null, flag: null })
    expect(parseLegacyDate('   ')).toEqual({ iso: null, flag: null })
  })
  it('returns null with a flag for junk and impossible dates', () => {
    expect(parseLegacyDate('abc').iso).toBeNull()
    expect(parseLegacyDate('abc').flag).toBeTruthy()
    expect(parseLegacyDate('31/2/2024').iso).toBeNull()
    expect(parseLegacyDate('31/2/2024').flag).toBeTruthy()
  })
})

describe('parseManualRow', () => {
  it('reads a used voucher whose ID is spelled n101', () => {
    const r = parseManualRow(manual(['n101', '', 'הילה', '3/7/2016', '30/6/2017', 'V', 'V', '', '', 'נוצל']))
    expect(r).toMatchObject({
      voucher_number: 'N.101', status: 'used', payer_name: 'הילה', date_ordered: '2016-07-03',
      expiry_date: '2017-06-30', legacy_ref: 'manual:3',
    })
  })
  it('keeps an expired voucher as new, because outdated is derived', () => {
    expect(parseManualRow(manual(['n104', 'x', 'y', '28/7/2017', '30/7/2018', 'V', '?', '', '', '!פג תוקף']))?.status).toBe('new')
  })
  it('maps not-paid/cancelled to cancelled', () => {
    expect(parseManualRow(manual(['n112', 'x', 'y', '16/12/2018', '31/12/2019', 'X', 'X', '', '', '!לא שולם/בוטל', 'לא שולם !']))?.status).toBe('cancelled')
  })
  it('returns null for a placeholder row with only an ID', () => {
    expect(parseManualRow(manual(['N242']))).toBeNull()
  })
  it('puts the paid flag and the note into the notes and detects compensation', () => {
    const r = parseManualRow(manual(['N211', 'פנינה', 'שושי', '7/1/2025', '31/1/2026', 'V', 'X', '', '', '!פג תוקף', 'פיצוי']))
    expect(r?.is_compensation).toBe(true)
    expect(r?.notes).toContain('פיצוי')
    expect(r?.notes).toContain('שולם')
  })
  it('flags a partial used date', () => {
    const r = parseManualRow(manual(['n133', 'a', 'b', '2/4/2021', '30/4/2022', '', 'V', '?/4/2021', '', 'נוצל']))
    expect(r?.used_at).toBe('2021-04-01')
    expect(r?.flags.length).toBeGreaterThan(0)
  })
  it('keeps a blank validity cell as new', () => {
    expect(parseManualRow(manual(['N241', 'x', 'y', '9/9/2026', '30/9/2027', '', '', '', '300', '', '70 עם אבנים']))?.status).toBe('new')
  })
})

describe('parseFormRow', () => {
  const base = { 0: 'N.303', 1: '(עותק מבוטל)', 5: '2026-2-4', 7: 'שושי', 11: 'עופרה', 9: 'אחותי היקרה', 13: 'באהבה', 15: 'לעיסוי 70 דקות', 16: '250', 24: '28/02/2027' }

  it('marks a copy row as a possible version of its own number and flags it', () => {
    const r = parseFormRow(form(formCells(base), 7))
    expect(r.voucher_number).toBe('N.303')
    expect(r.versionOf).toBe('N.303')
    expect(r.flags.length).toBeGreaterThan(0)
    expect(r.legacy_ref).toBe('form:7')
  })
  it('maps cancelled, used and new', () => {
    expect(parseFormRow(form(formCells({ ...base, 1: 'בוטל' }))).status).toBe('cancelled')
    expect(parseFormRow(form(formCells({ ...base, 1: 'נוצל', 2: '29/8/2026' }))).status).toBe('used')
    expect(parseFormRow(form(formCells({ ...base, 1: 'חדש' }))).status).toBe('new')
  })
  it('joins dedication and greeting with a line break, and reads amount, expiry and links', () => {
    const r = parseFormRow(form(formCells({ ...base, 1: 'חדש', 27: 'https://x/pdf', 28: 'https://x/jpg' })))
    expect(r.content).toBe('אחותי היקרה\nבאהבה')
    expect(r.amount).toBe(250)
    expect(r.expiry_date).toBe('2027-02-28')
    expect(r.date_ordered).toBe('2026-02-04')
    expect(r.pdf_url).toBe('https://x/pdf')
    expect(r.jpg_url).toBe('https://x/jpg')
    expect(r.receiver_name).toBe('שושי')
    expect(r.payer_name).toBe('עופרה')
  })
  it('falls back to the typed service text when the cleaned cell is a stray number', () => {
    const r = parseFormRow(form(formCells({ ...base, 1: 'חדש', 14: 'לעיסוי 70 דקות', 15: '280', 16: '300' })))
    expect(r.voucher_type).toBe('לעיסוי 70 דקות')
    expect(r.amount).toBe(300)
  })
  it('does not treat a numeric service cell as the voucher type', () => {
    const r = parseFormRow(form(formCells({ ...base, 1: 'חדש', 15: '280' })))
    expect(r.voucher_type).toBeNull()
  })
})

describe('findDuplicatePairs', () => {
  const v = (voucher_number: string, notes: string | null, status: ParsedLegacyVoucher['status'] = 'new'): ParsedLegacyVoucher => ({
    voucher_number, legacy_ref: voucher_number, status, date_ordered: null, used_at: null, receiver_name: null,
    payer_name: null, voucher_type: null, amount: null, expiry_date: null, content: null, notes, pdf_url: null,
    jpg_url: null, versionOf: null, flags: [], is_compensation: false,
  })

  it('finds a voucher whose note names another existing voucher', () => {
    const pairs = findDuplicatePairs([v('N.241', 'נעשה גם בסקריפט  (N.326)'), v('N.326', null)])
    expect(pairs).toEqual([{ kept: 'N.326', duplicate: 'N.241' }])
  })
  it('ignores a number that is not in the data, itself, and cancelled vouchers', () => {
    expect(findDuplicatePairs([v('N.241', 'ראה N.999')])).toEqual([])
    expect(findDuplicatePairs([v('N.241', 'N.241')])).toEqual([])
    expect(findDuplicatePairs([v('N.317', 'הוחלף ב-N237', 'cancelled'), v('N.237', null)])).toEqual([])
  })
})
