import { describe, expect, it } from 'vitest'
import { mailHref, telHref, whatsappHref } from './contact'

describe('telHref', () => {
  it('keeps digits and a leading plus only', () => {
    expect(telHref('050-123 4567')).toBe('tel:0501234567')
    expect(telHref('+972 50-123-4567')).toBe('tel:+972501234567')
  })
  it('returns null for empty or digitless text', () => {
    expect(telHref(null)).toBeNull()
    expect(telHref('  ')).toBeNull()
    expect(telHref('abc')).toBeNull()
  })
})

describe('whatsappHref', () => {
  it('turns an Israeli mobile number into an international wa.me link', () => {
    expect(whatsappHref('050-123 4567')).toBe('https://wa.me/972501234567')
  })
  it('accepts numbers already in international form', () => {
    expect(whatsappHref('+972501234567')).toBe('https://wa.me/972501234567')
    expect(whatsappHref('972501234567')).toBe('https://wa.me/972501234567')
    expect(whatsappHref('+1 415 555 2671')).toBe('https://wa.me/14155552671')
  })
  it('offers no link for landlines or unusable numbers', () => {
    expect(whatsappHref('04-6381234')).toBeNull()
    expect(whatsappHref(null)).toBeNull()
    expect(whatsappHref('123')).toBeNull()
  })
})

describe('mailHref', () => {
  it('builds a mailto link and ignores empty values', () => {
    expect(mailHref(' dana@example.com ')).toBe('mailto:dana@example.com')
    expect(mailHref('')).toBeNull()
    expect(mailHref(null)).toBeNull()
  })
})
