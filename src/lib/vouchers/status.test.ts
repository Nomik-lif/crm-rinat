import { describe, expect, it } from 'vitest'
import { effectiveStatus, showsExpiry, statusLabels } from './status'

// 2026-12-06 12:00 in Jerusalem (10:00 UTC)
const now = new Date('2026-12-06T10:00:00Z')

describe('effectiveStatus', () => {
  it('shows a new voucher with a past expiry as outdated', () => {
    expect(effectiveStatus('new', '2026-12-05', now)).toBe('outdated')
  })
  it('keeps a voucher new on its expiry day', () => {
    expect(effectiveStatus('new', '2026-12-06', now)).toBe('new')
  })
  it('never changes a used, cancelled or duplicate voucher', () => {
    expect(effectiveStatus('used', '2020-01-01', now)).toBe('used')
    expect(effectiveStatus('cancelled', '2020-01-01', now)).toBe('cancelled')
    expect(effectiveStatus('duplicate', '2020-01-01', now)).toBe('duplicate')
  })
  it('keeps a voucher without an expiry new', () => {
    expect(effectiveStatus('new', null, now)).toBe('new')
  })
  it('uses the Jerusalem date, not the UTC date', () => {
    // 22:30 UTC on 5 Dec is already 6 Dec 00:30 in Jerusalem, so 5 Dec has passed
    expect(effectiveStatus('new', '2026-12-05', new Date('2026-12-05T22:30:00Z'))).toBe('outdated')
  })
})

describe('statusLabels', () => {
  it('has the Hebrew label for every status', () => {
    expect(statusLabels).toEqual({
      new: 'זמין', used: 'נוצל', cancelled: 'בוטל', duplicate: 'כפול', outdated: 'פג תוקף',
    })
  })
})

describe('showsExpiry', () => {
  it('is for vouchers that can still be, or could have been, redeemed', () => {
    expect([showsExpiry('new'), showsExpiry('outdated')]).toEqual([true, true])
  })

  it('is not for used, cancelled or duplicate vouchers', () => {
    expect([showsExpiry('used'), showsExpiry('cancelled'), showsExpiry('duplicate')]).toEqual([false, false, false])
  })
})
