import { describe, expect, it } from 'vitest'
import { defaultExpiry } from './defaults'

describe('defaultExpiry', () => {
  it('is the end of the same month, one year ahead', () => {
    expect(defaultExpiry('2026-03-25')).toBe('2027-03-31')
    expect(defaultExpiry('2026-12-09')).toBe('2027-12-31')
    expect(defaultExpiry('2026-04-01')).toBe('2027-04-30')
  })
  it('knows how long February is that year', () => {
    expect(defaultExpiry('2026-02-10')).toBe('2027-02-28')
    expect(defaultExpiry('2027-02-28')).toBe('2028-02-29')
  })
})
