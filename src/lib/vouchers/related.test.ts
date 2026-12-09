import { describe, expect, it } from 'vitest'
import type { LinkedVoucher } from './client-list'
import { redeemedText } from './redemption'
import { otherVouchers } from './related'

const voucher = (id: string, over: Partial<LinkedVoucher> = {}): LinkedVoucher => ({
  id, voucher_number: `N.${id}`, status: 'new', version: 1, version_count: 1, receiver_name: null, payer_name: null,
  voucher_type: null, amount: null, expiry_date: null, date_ordered: `2026-01-0${id}`, notes: null, deleted_at: null,
  used_at: null, receiver_client_id: null, payer_client_id: null, redeemed_client_id: null, ...over,
})
const clients = [{ id: 'c1', first_name: 'דנה', last_name: 'לוי', alternative_names: ['דני'], deleted_at: null }]
const ids = (rows: { id: string }[]) => rows.map((r) => r.id)

describe('otherVouchers', () => {
  const all = [
    voucher('1', { payer_name: 'דנה לוי' }),
    voucher('2', { payer_name: 'דני לוי', deleted_at: '2026-02-01', status: 'cancelled' }),
    voucher('3', { payer_name: 'משה  כהן' }),
    voucher('4', { payer_name: 'משה כהן' }),
    voucher('5', { receiver_name: 'דנה לוי', payer_name: 'משה' }),
    voucher('6', { payer_name: 'משה' }),
    voucher('7', { payer_name: 'אחר', payer_client_id: 'c1' }),
  ]
  const person = (name: string | null, clientId: string | null = null) => ({ name, clientId })
  it('finds a client in either role, under any of their names, archived included, newest first, without itself', () => {
    expect(ids(otherVouchers(all, '1', person('דנה לוי'), clients))).toEqual(['7', '5', '2'])
  })
  it('matches the exact full name of someone who is not a client, in either role', () => {
    const more = [...all, voucher('8', { receiver_name: 'משה כהן' })]
    expect(ids(otherVouchers(more, '3', person('משה  כהן'), clients))).toEqual(['8', '4'])
  })
  it('never matches on a first name alone or on no name', () => {
    expect(otherVouchers(all, '5', person('משה'), clients)).toEqual([])
    expect(otherVouchers(all, '5', person(null), clients)).toEqual([])
  })
  it('lists a voucher the person both ordered and received only once', () => {
    const own = [voucher('9', { payer_name: 'דנה לוי', receiver_name: 'דנה לוי' })]
    expect(ids(otherVouchers(own, '1', person('דנה לוי'), clients))).toEqual(['9'])
  })
})

describe('redeemedText', () => {
  it('gives the day in Israel, or says it is missing', () => {
    expect(redeemedText('2026-03-04T22:30:00Z')).toBe('מומש בתאריך: 5.3.2026')
    expect(redeemedText(null)).toBe('מומש בתאריך: (חסר)')
  })
})
