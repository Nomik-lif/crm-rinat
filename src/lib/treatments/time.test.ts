import { describe, expect, it } from 'vitest'
import { fromLocalInput, toLocalInput } from './time'

describe('Israel time', () => {
  it('summer and winter offsets', () => {
    expect(fromLocalInput('2026-07-01T10:00')?.toISOString()).toBe('2026-07-01T07:00:00.000Z')
    expect(fromLocalInput('2026-12-01T10:00')?.toISOString()).toBe('2026-12-01T08:00:00.000Z')
  })
  it('round trips around midnight', () =>
    expect(toLocalInput(fromLocalInput('2026-12-01T00:00')!)).toBe('2026-12-01T00:00'))
  it('rejects the skipped hour', () => expect(fromLocalInput('2026-03-27T02:30')).toBeNull())
  it('takes the first of a repeated hour', () =>
    expect(fromLocalInput('2026-10-25T01:30')?.toISOString()).toBe('2026-10-24T22:30:00.000Z'))
  it.each(['', 'abc', '2026-02-30T10:00'])('rejects %s', (v) => expect(fromLocalInput(v)).toBeNull())
})
