import { describe, expect, it } from 'vitest'
import { addBlockReason, dateWarning, prefill, priceWarning, referencePrice, voucherNote } from './rules'

const type = { id: 't', name: 'x', default_price: 280, duration_minutes: 60, is_active: true }

describe('treatment rules', () => {
  it('personal price wins', () => {
    expect(prefill(200, type)).toEqual({ price: '200', duration_minutes: '60' })
    expect(prefill(null, type)).toEqual({ price: '280', duration_minutes: '60' })
    expect(prefill(0, type).price).toBe('0')
    expect(referencePrice(null, undefined)).toBeNull()
  })
  it('empties fields the type lacks', () =>
    expect(prefill(null, { ...type, default_price: null, duration_minutes: null })).toEqual({ price: '', duration_minutes: '' }))
  it('warns only beyond 15%', () => {
    expect(priceWarning('322', 280)).toBeNull()
    expect(priceWarning('238', 280)).toBeNull()
    expect(priceWarning('323', 280)).toBeTruthy()
    expect(priceWarning('237', 280)).toBeTruthy()
  })
  it('no reference, no warning', () => {
    expect(priceWarning('500', null)).toBeNull()
    expect(priceWarning('500', 0)).toBeNull()
    expect(priceWarning('', 280)).toBeNull()
  })
  it('warns beyond 24 hours either way', () => {
    const now = new Date('2026-12-06T10:00:00Z') // 12:00 in Israel
    expect(dateWarning('2026-12-05T12:00', now)).toBeNull()
    expect(dateWarning('2026-12-05T11:59', now)).toBeTruthy()
    expect(dateWarning('2026-12-07T12:01', now)).toBeTruthy()
    expect(dateWarning('', now)).toBeNull()
  })
  it('notes that a voucher cannot be linked yet', () => {
    expect(voucherNote('voucher')).toBeTruthy()
    expect(voucherNote('cash')).toBeNull()
  })
  it('blocks inactive and archived clients', () => {
    expect(addBlockReason({ is_active: true, deleted_at: null })).toBeNull()
    expect(addBlockReason({ is_active: false, deleted_at: null })).toBe('לקוחה לא פעילה')
    expect(addBlockReason({ is_active: true, deleted_at: '2026-01-01' })).toBe('הלקוחה בארכיון')
  })
})
