import { describe, expect, it } from 'vitest'
import { voucherWarnings, type VoucherDraft } from './warnings'

const valid: VoucherDraft = {
  voucher_number: 'N.401',
  date_ordered: '2026-12-01',
  receiver_name: 'דנה',
  amount: '280',
  expiry_date: '2027-12-01',
  pdf_url: 'https://drive.google.com/file/d/x',
  jpg_url: 'https://drive.google.com/file/d/y',
}

describe('voucherWarnings', () => {
  it('gives no warnings for a complete draft', () => {
    expect(Object.values(voucherWarnings(valid)).every((w) => w === null)).toBe(true)
  })

  it('warns about an empty link', () => {
    expect(voucherWarnings({ ...valid, pdf_url: '' }).pdf_url).toBeTruthy()
  })

  it.each(['drive.google.com/x', 'javascript:alert(1)', 'not a link'])('warns about the link %j', (url) => {
    expect(voucherWarnings({ ...valid, jpg_url: url }).jpg_url).toBeTruthy()
  })

  it('accepts an http link', () => {
    expect(voucherWarnings({ ...valid, jpg_url: 'http://example.com/a.jpg' }).jpg_url).toBeNull()
  })

  it('warns about a missing or oddly formatted number', () => {
    expect(voucherWarnings({ ...valid, voucher_number: '' }).voucher_number).toBeTruthy()
    expect(voucherWarnings({ ...valid, voucher_number: 'abc' }).voucher_number).toBeTruthy()
  })

  it('warns about a missing amount, expiry and receiver', () => {
    expect(voucherWarnings({ ...valid, amount: '' }).amount).toBeTruthy()
    expect(voucherWarnings({ ...valid, expiry_date: '' }).expiry_date).toBeTruthy()
    expect(voucherWarnings({ ...valid, receiver_name: '  ' }).receiver_name).toBeTruthy()
  })

  it('warns when the expiry is before the order date', () => {
    expect(voucherWarnings({ ...valid, expiry_date: '2026-11-30' }).expiry_date).toBeTruthy()
  })

  it('does not throw on garbage dates', () => {
    expect(() => voucherWarnings({ ...valid, date_ordered: 'x', expiry_date: 'y' })).not.toThrow()
  })
})
