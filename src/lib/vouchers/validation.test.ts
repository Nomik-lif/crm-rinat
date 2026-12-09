import { describe, expect, it } from 'vitest'
import { emptyVoucherForm, parseVoucherForm, type VoucherFormValues } from './validation'

const base: VoucherFormValues = { ...emptyVoucherForm, receiver_name: 'דנה' }

describe('parseVoucherForm', () => {
  it('rejects an amount that is not a number', () => {
    const r = parseVoucherForm({ ...base, amount: 'abc' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.amount).toBeTruthy()
  })

  it('accepts a number or an empty amount', () => {
    const a = parseVoucherForm({ ...base, amount: '250' })
    expect(a.ok && a.data.amount).toBe(250)
    const b = parseVoucherForm({ ...base, amount: '' })
    expect(b.ok && b.data.amount).toBeNull()
  })

  it('rejects a date that does not exist', () => {
    const r = parseVoucherForm({ ...base, expiry_date: '2026-02-30' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.expiry_date).toBeTruthy()
  })

  it('accepts a real date', () => {
    const r = parseVoucherForm({ ...base, date_ordered: '2026-02-28' })
    expect(r.ok && r.data.date_ordered).toBe('2026-02-28')
  })

  it('turns empty optional fields into null', () => {
    const r = parseVoucherForm(base)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.data.payer_name).toBeNull()
      expect(r.data.notes).toBeNull()
      expect(r.data.pdf_url).toBeNull()
      expect(r.data.receiver_client_id).toBeNull()
    }
  })

  it('normalises the number and lets a blank number through', () => {
    const a = parseVoucherForm({ ...base, voucher_number: ' n.330 ' })
    expect(a.ok && a.data.voucher_number).toBe('N.330')
    const b = parseVoucherForm({ ...base, voucher_number: '' })
    expect(b.ok && b.data.voucher_number).toBe('')
  })

  it('accepts a form where everything is empty', () => {
    expect(parseVoucherForm(emptyVoucherForm).ok).toBe(true)
  })
})
