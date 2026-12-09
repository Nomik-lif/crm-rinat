import { describe, expect, it } from 'vitest'
import { statusChange, treatmentLinkText } from './redemption'
import { emptyVoucherForm, parseVoucherForm } from './validation'

describe('status in the voucher form', () => {
  const parse = (status: string, used_on: string) => parseVoucherForm({ ...emptyVoucherForm, status, used_on })

  it('reads an empty status as new', () => {
    const r = parse('', '')
    expect(r.ok && [r.data.status, r.data.used_on]).toEqual(['new', null])
  })
  it('takes a redemption date only for a used voucher', () => {
    expect(parse('used', '2026-06-10').ok).toBe(true)
    expect(parse('used', '').ok).toBe(true)
    expect(parse('', '2026-06-10').ok).toBe(false)
    expect(parse('cancelled', '2026-06-10').ok).toBe(false)
    expect(parse('used', '2026-02-30').ok).toBe(false)
    expect(parse('nonsense', '').ok).toBe(false)
  })
})

describe('statusChange', () => {
  const used = { status: 'used' as const, used_at: '2026-06-10T07:30:00+00:00' }

  it('changes nothing when status and day are the same, keeping the recorded time', () => {
    expect(statusChange(used, { status: 'used', used_on: '2026-06-10' })).toBeNull()
    expect(statusChange({ status: 'new', used_at: null }, { status: 'new', used_on: null })).toBeNull()
  })
  it('sets or clears the redemption date', () => {
    expect(statusChange({ status: 'new', used_at: null }, { status: 'used', used_on: '2026-06-12' }))
      .toEqual({ patch: { status: 'used', used_at: '2026-06-12T12:00:00Z' }, unlinkTreatment: false })
    expect(statusChange(used, { status: 'used', used_on: null })?.patch).toEqual({ status: 'used', used_at: null })
  })
  it('unlinks the treatment and redeemer when a voucher stops being used', () => {
    expect(statusChange(used, { status: 'new', used_on: null })).toEqual({
      patch: { status: 'new', used_at: null, treatment_id: null, redeemed_client_id: null }, unlinkTreatment: true,
    })
  })
  it('forgets the kept voucher when it stops being a duplicate', () => {
    expect(statusChange({ status: 'duplicate', used_at: null }, { status: 'new', used_on: null })?.patch)
      .toEqual({ status: 'new', used_at: null, duplicate_of: null })
  })
})

describe('treatmentLinkText', () => {
  it('names the treatment date in clinic time', () => {
    expect(treatmentLinkText('2026-03-04T22:30:00Z')).toBe('לטיפול מתאריך 5.3.2026')
  })

  it('stays short when there is no date', () => {
    expect(treatmentLinkText(null)).toBe('לטיפול')
  })
})
