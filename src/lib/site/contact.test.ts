import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { emailAddress, giftWhatsappUrl, telUrl, whatsappUrl } from './contact'

describe('public contact details', () => {
  it('calls and messages the clinic number', () => {
    expect(telUrl).toBe('tel:+972523493307')
    expect(whatsappUrl).toBe('https://wa.me/972523493307')
  })

  it('opens the gift voucher message with its text ready', () => {
    expect(decodeURIComponent(giftWhatsappUrl)).toBe('https://wa.me/972523493307?text=היי, אני מעוניינת להזמין שובר מתנה')
  })

  it('builds a valid email address only when asked', () => {
    expect(emailAddress()).toMatch(/^[a-z]+@gmail\.com$/)
  })

  it('never writes the address in the source, where harvesting bots could read it', () => {
    const source = readFileSync('src/lib/site/contact.ts', 'utf8')
    expect(source).not.toContain('@gmail')
    expect(source).not.toContain(emailAddress().split('@')[0])
  })
})
