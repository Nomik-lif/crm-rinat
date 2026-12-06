import { describe, expect, it } from 'vitest'
import { isCanonicalVoucherNumber, normalizeVoucherNumber } from './id'

describe('normalizeVoucherNumber', () => {
  it.each([
    ['n101', 'N.101'],
    ['N161', 'N.161'],
    ['N 300', 'N.300'],
    [' n.300 ', 'N.300'],
    ['N.300', 'N.300'],
  ])('turns %j into %j', (input, expected) => {
    expect(normalizeVoucherNumber(input)).toBe(expected)
  })

  it('leaves other text trimmed but unchanged', () => {
    expect(normalizeVoucherNumber('abc')).toBe('abc')
    expect(normalizeVoucherNumber('  abc ')).toBe('abc')
  })

  it('keeps an empty input empty', () => {
    expect(normalizeVoucherNumber('')).toBe('')
    expect(normalizeVoucherNumber('   ')).toBe('')
  })
})

describe('isCanonicalVoucherNumber', () => {
  it('accepts N. followed by digits only', () => {
    expect(isCanonicalVoucherNumber('N.4')).toBe(true)
    expect(isCanonicalVoucherNumber('N.')).toBe(false)
    expect(isCanonicalVoucherNumber('n.300')).toBe(false)
    expect(isCanonicalVoucherNumber('N.30a')).toBe(false)
  })
})
