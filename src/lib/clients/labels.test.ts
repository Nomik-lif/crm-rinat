import { describe, expect, it } from 'vitest'
import { consentLabel } from './labels'

describe('consentLabel', () => {
  it('reads the same for every gender', () => {
    expect(consentLabel(true)).toBe('מאושר')
    expect(consentLabel(false)).toBe('לא מאושר')
    expect(consentLabel(null)).toBe('לא מאושר')
  })
})
