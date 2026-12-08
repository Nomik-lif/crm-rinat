import { describe, expect, it } from 'vitest'
import { cardChatHref, parseFrom, withFrom } from './from'

const A = '11111111-1111-1111-1111-111111111111'
const B = '22222222-2222-2222-2222-222222222222'

describe('withFrom', () => {
  it('remembers the card a link leaves from', () => {
    expect(withFrom(`/admin/clients/${A}`, `/admin/vouchers/${B}`)).toBe(`/admin/clients/${A}?from=%2Fadmin%2Fvouchers%2F${B}`)
  })
  it('leaves the link alone when it points at the same card or there is no source', () => {
    expect(withFrom(`/admin/clients/${A}`, `/admin/clients/${A}`)).toBe(`/admin/clients/${A}`)
    expect(withFrom('/admin/vouchers', null)).toBe('/admin/vouchers')
  })
})

describe('parseFrom', () => {
  it('reads the three kinds of card', () => {
    expect(parseFrom(`/admin/clients/${A}`)).toEqual({ type: 'client', id: A, path: `/admin/clients/${A}` })
    expect(parseFrom(`/admin/clients/${A}/treatments/${B}`)).toMatchObject({ type: 'treatment', id: B, clientId: A })
    expect(parseFrom(`/admin/vouchers/${A}`)).toMatchObject({ type: 'voucher', id: A })
  })
  it('refuses anything else, so the parameter cannot send anyone elsewhere', () => {
    for (const bad of [undefined, '', 'https://evil.example', '//evil.example', `/admin/clients/${A}/edit`, `/admin/clients/${A}?x=1`, '/admin/vouchers/N.328']) {
      expect(parseFrom(bad)).toBeNull()
    }
  })
})

describe('cardChatHref', () => {
  const card = `/admin/clients/${A}`
  it('opens the questions inside the card, keeping where we came from, and closes them again', () => {
    expect(cardChatHref(card, undefined, false)).toBe(`${card}?chat=1#chat`)
    expect(cardChatHref(card, `/admin/vouchers/${B}`, false)).toBe(`${card}?from=%2Fadmin%2Fvouchers%2F${B}&chat=1#chat`)
    expect(cardChatHref(card, undefined, true)).toBe(card)
  })
})
