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
  it('finds a client under any of their names, archived vouchers included, newest first, without itself', () => {
    expect(ids(otherVouchers(all, '1', 'payer', { name: 'דנה לוי', clientId: null }, clients))).toEqual(['7', '2'])
  })
  it('matches the exact full name of someone who is not a client', () => {
    expect(ids(otherVouchers(all, '3', 'payer', { name: 'משה  כהן', clientId: null }, clients))).toEqual(['4'])
  })
  it('never matches on a first name alone or on no name', () => {
    expect(otherVouchers(all, '5', 'payer', { name: 'משה', clientId: null }, clients)).toEqual([])
    expect(otherVouchers(all, '5', 'payer', { name: null, clientId: null }, clients)).toEqual([])
  })
  it('looks only at the asked role', () => {
    expect(ids(otherVouchers(all, '1', 'receiver', { name: 'דנה לוי', clientId: null }, clients))).toEqual(['5'])
  })
})

describe('redeemedText', () => {
  it('gives the day in Israel, or says it is missing', () => {
    expect(redeemedText('2026-03-04T22:30:00Z')).toBe('מומש בתאריך: 5.3.2026')
    expect(redeemedText(null)).toBe('מומש בתאריך: (חסר)')
  })
})
