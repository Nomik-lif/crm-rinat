import { describe, expect, it } from 'vitest'
import { aboutItem, chatHref } from './about'

const data = {
  clients: [{ id: 'c1', first_name: 'דנה', last_name: 'לוי' }],
  treatments: [{ id: 't1', client_id: 'c1' }],
  vouchers: [{ id: 'v1', voucher_number: 'N.234' }],
}

describe('aboutItem', () => {
  it('names the item a card link points at and offers questions about it', () => {
    expect(aboutItem('client:c1', data)).toMatchObject({ focus: { type: 'client', id: 'c1' }, label: 'דנה לוי' })
    expect(aboutItem('treatment:t1', data)?.label).toBe('טיפול של דנה לוי')
    expect(aboutItem('voucher:v1', data)?.suggestions[0]).toContain('N.234')
  })
  it('is null for nothing, an unknown id or a made-up type', () => {
    for (const value of [undefined, 'client:zz', 'receipt:c1', 'junk']) expect(aboutItem(value, data)).toBeNull()
  })
  it('builds the card link', () => expect(chatHref('voucher', 'v1')).toBe('/admin?about=voucher:v1#chat'))
})
