import { describe, expect, it } from 'vitest'
import { emptyVoucherFilter, filterVouchers, type VoucherListRow } from './list'

const now = new Date('2026-12-06T10:00:00Z')

function row(over: Partial<VoucherListRow>): VoucherListRow {
  return {
    id: 'v1', voucher_number: 'N.303', status: 'new', version: 1, version_count: 1,
    receiver_name: 'דנה כהן', payer_name: 'יוסי לוי', voucher_type: 'עיסוי זוגי', amount: 280,
    expiry_date: '2027-01-01', date_ordered: '2026-11-01', notes: null, deleted_at: null, used_at: null,
    ...over,
  }
}

const f = (over: Partial<typeof emptyVoucherFilter>) => ({ ...emptyVoucherFilter, ...over })

describe('filterVouchers versions and archive', () => {
  const rows = [row({ version: 1, version_count: 2 }), row({ version: 2, version_count: 2 })]

  it('shows only the latest version by default', () => {
    expect(filterVouchers(rows, emptyVoucherFilter, now).map((r) => r.version)).toEqual([2])
  })
  it('shows every version when asked', () => {
    expect(filterVouchers(rows, f({ versions: 'with' }), now)).toHaveLength(2)
  })
  it('keeps old revisions directly under their latest version, newest first', () => {
    const mixed = [
      row({ id: 'a', voucher_number: 'N.303', version: 1, version_count: 2, date_ordered: '2026-11-01' }),
      row({ id: 'b', voucher_number: 'N.410', version: 1, version_count: 1, date_ordered: '2026-11-01' }),
      row({ id: 'a', voucher_number: 'N.303', version: 2, version_count: 2, date_ordered: '2026-11-01' }),
    ]
    expect(filterVouchers(mixed, f({ versions: 'with' }), now).map((r) => `${r.id}${r.version}`)).toEqual(['b1', 'a2', 'a1'])
  })
  it('can keep only the vouchers that have older versions, with all their versions', () => {
    const mixed = [...rows, row({ id: 'single', version: 1, version_count: 1 })]
    expect(filterVouchers(mixed, f({ versions: 'only' }), now).map((r) => `${r.id}${r.version}`)).toEqual(['v12', 'v11'])
  })
  it('hides archived vouchers unless asked', () => {
    const archived = [row({ id: 'v2', deleted_at: '2026-12-01T00:00:00Z' })]
    expect(filterVouchers(archived, emptyVoucherFilter, now)).toHaveLength(0)
    expect(filterVouchers(archived, f({ archived: 'with' }), now)).toHaveLength(1)
    expect(filterVouchers([...archived, row({})], f({ archived: 'only' }), now).map((r) => r.id)).toEqual(['v2'])
  })
})

describe('filterVouchers expired', () => {
  const rows = [row({ id: 'ok', expiry_date: '2027-01-01' }), row({ id: 'old', expiry_date: '2026-01-01' })]
  const ids = (over: Partial<typeof emptyVoucherFilter>) => filterVouchers(rows, f(over), now).map((r) => r.id)

  it('hides expired vouchers by default', () => {
    expect(ids({})).toEqual(['ok'])
  })
  it('can include them, or show only them', () => {
    expect(ids({ expired: 'with' }).sort()).toEqual(['ok', 'old'])
    expect(ids({ expired: 'only' })).toEqual(['old'])
  })
  it('shows them when the status filter asks for expired', () => {
    expect(ids({ status: 'outdated' })).toEqual(['old'])
  })
  it('never hides used or cancelled vouchers because of an old expiry date', () => {
    const done = [row({ id: 'u', status: 'used', expiry_date: '2020-01-01' })]
    expect(filterVouchers(done, emptyVoucherFilter, now)).toHaveLength(1)
  })
})

describe('filterVouchers search', () => {
  const rows = [
    row({ id: 'a', voucher_number: 'N.303', receiver_name: 'דנה כהן', payer_name: 'יוסי לוי', voucher_type: 'עיסוי זוגי', notes: 'מתנה ליום הולדת' }),
    row({ id: 'b', voucher_number: 'N.410', receiver_name: 'רונית', payer_name: null, voucher_type: 'שיאצו', notes: null }),
  ]
  const ids = (q: string) => filterVouchers(rows, f({ q }), now).map((r) => r.id)

  it('matches a number typed with a space after the prefix', () => {
    expect(ids('N 303')).toEqual(['a'])
    expect(ids('n. 303')).toEqual(['a'])
  })
  it('matches the number in any spelling', () => {
    expect(ids('n.303')).toEqual(['a'])
    expect(ids('303')).toEqual(['a'])
    expect(ids('N303')).toEqual(['a'])
  })
  it('matches receiver, payer, type and notes, ignoring case', () => {
    expect(ids('דנה')).toEqual(['a'])
    expect(ids('יוסי')).toEqual(['a'])
    expect(ids('שיאצו')).toEqual(['b'])
    expect(ids('הולדת')).toEqual(['a'])
  })
  it('requires every word to match', () => {
    expect(ids('דנה עיסוי')).toEqual(['a'])
    expect(ids('דנה שיאצו')).toEqual([])
  })
  it('does not throw on special characters and treats blank search as no search', () => {
    expect(() => ids('(*\\')).not.toThrow()
    expect(ids('   ')).toHaveLength(2)
  })
  it('does not match every voucher for a bare "N."', () => {
    expect(ids('N.')).toEqual([])
  })
})

describe('filterVouchers status filter', () => {
  const rows = [
    row({ id: 'old', status: 'new', expiry_date: '2026-01-01' }),
    row({ id: 'fresh', status: 'new', expiry_date: '2027-01-01' }),
  ]
  it('uses the effective status', () => {
    expect(filterVouchers(rows, f({ status: 'outdated' }), now).map((r) => r.id)).toEqual(['old'])
    expect(filterVouchers(rows, f({ status: 'new' }), now).map((r) => r.id)).toEqual(['fresh'])
  })
})

describe('filterVouchers order', () => {
  it('puts the newest order date first', () => {
    const rows = [
      row({ id: 'a', date_ordered: '2026-01-01' }),
      row({ id: 'b', date_ordered: '2026-06-01' }),
      row({ id: 'c', date_ordered: null }),
    ]
    expect(filterVouchers(rows, emptyVoucherFilter, now).map((r) => r.id)).toEqual(['b', 'a', 'c'])
  })
})
