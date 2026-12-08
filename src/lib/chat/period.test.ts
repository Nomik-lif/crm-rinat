import { describe, expect, it } from 'vitest'
import cases from './hebrew-cases.json'
import { detectPeriod, periodRange } from './period'

const now = new Date('2026-12-08T10:00:00Z') // a Tuesday

describe('detectPeriod', () => {
  it('finds the period of every Hebrew test question, and none where none is named', () => {
    for (const c of cases as { q: string; period?: string }[]) {
      if (c.period) expect(detectPeriod(c.q), c.q).toBe(c.period)
    }
    expect(detectPeriod('מי חגגה במאי?')).toBe('month:5')
    expect(detectPeriod('מי הלקוחה הכי נאמנה שלי')).toBeNull()
  })
})

describe('periodRange', () => {
  it('covers weeks (from Sunday), months and years', () => {
    expect(periodRange('this_week', now)).toMatchObject({ from: '2026-12-06', to: '2026-12-12' })
    expect(periodRange('this_month', now)).toMatchObject({ from: '2026-12-01', to: '2026-12-31' })
    expect(periodRange('last_month', now)).toMatchObject({ from: '2026-11-01', to: '2026-11-30' })
    expect(periodRange('last_year', now)).toMatchObject({ from: '2025-01-01', to: '2025-12-31' })
  })
  it('reads a named month as the latest one that has started', () => {
    expect(periodRange('month:3', now).from).toBe('2026-03-01')
    expect(periodRange('month:12', new Date('2027-01-10T00:00:00Z')).from).toBe('2026-12-01')
  })
})
