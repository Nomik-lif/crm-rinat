import { describe, expect, it } from 'vitest'
import { parseTreatmentForm, parseTypeForm, toUpdate } from './validation'

const ok = { treatment_type_id: 't', date: '2026-12-01T10:00', duration_minutes: '', price: '0', payment_method: 'pending', payer_name: ' ', notes: '', voucher_id: '' }

describe('parseTreatmentForm', () => {
  it('accepts price 0 and blanks as null', () => {
    const r = parseTreatmentForm(ok)
    expect(r.ok && r.data).toMatchObject({ price: 0, duration_minutes: null, payer_name: null, notes: null, treatment_date: '2026-12-01T08:00:00.000Z' })
  })
  it.each([['treatment_type_id', ''], ['date', ''], ['price', ''], ['price', '-5'], ['price', '12.5'], ['payment_method', 'מזומן'], ['payment_method', 'toString'], ['duration_minutes', '0']])(
    'rejects %s=%s', (key, value) => {
      const r = parseTreatmentForm({ ...ok, [key]: value })
      expect(!r.ok && r.errors[key as keyof typeof ok]).toBeTruthy()
    })
  it('lets an imported treatment keep an unknown price and payment method', () => {
    const r = parseTreatmentForm({ ...ok, price: '', payment_method: '' }, { imported: true })
    expect(r.ok && r.data).toMatchObject({ price: null, payment_method: null })
  })
  it('still rejects a wrong price or method on an imported treatment', () => {
    expect(parseTreatmentForm({ ...ok, price: '-5' }, { imported: true }).ok).toBe(false)
    expect(parseTreatmentForm({ ...ok, payment_method: 'x' }, { imported: true }).ok).toBe(false)
  })
  it('locked update keeps money fields out', () => {
    const r = parseTreatmentForm(ok)
    if (!r.ok) throw new Error('invalid')
    expect(toUpdate(r.data, true)).not.toHaveProperty('price')
    expect(toUpdate(r.data, true)).not.toHaveProperty('payment_method')
    expect(toUpdate(r.data, false)).toHaveProperty('price', 0)
  })
})

describe('parseTypeForm', () => {
  it('needs a name; price and length optional', () => {
    expect(parseTypeForm({ name: ' ', default_price: '', duration_minutes: '', is_active: true }).ok).toBe(false)
    const r = parseTypeForm({ name: ' שיאצו ', default_price: '', duration_minutes: '', is_active: true })
    expect(r.ok && r.data).toMatchObject({ name: 'שיאצו', default_price: null, duration_minutes: null })
  })
})
