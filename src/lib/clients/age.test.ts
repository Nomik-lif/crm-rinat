import { describe, expect, it } from 'vitest'
import { approximateAge } from './labels'

describe('approximateAge', () => {
  it('is the current year minus the birth year', () => {
    expect(approximateAge(1977, '2026-12-09')).toBe(49)
    expect(approximateAge(2026, '2026-01-01')).toBe(0)
  })
  it('is nothing without a birth year, or for a year in the future', () => {
    expect(approximateAge(null, '2026-12-09')).toBeNull()
    expect(approximateAge(2030, '2026-12-09')).toBeNull()
  })
})
