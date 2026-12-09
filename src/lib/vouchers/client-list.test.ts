import { describe, expect, it } from 'vitest'
import { clientVouchers, type LinkedVoucher } from './client-list'

const clients = [
  { id: '1', first_name: 'דנה', last_name: 'לוי', alternative_names: [], deleted_at: null },
  { id: '2', first_name: 'רחל', last_name: 'כהן', alternative_names: [], deleted_at: null },
]
const voucher = (id: string, extra: Partial<LinkedVoucher>): LinkedVoucher => ({
  id, voucher_number: id, status: 'new', version: 1, version_count: 1, receiver_name: null, payer_name: null, voucher_type: null,
  amount: null, expiry_date: null, date_ordered: null, notes: null, deleted_at: null, used_at: null,
  receiver_client_id: null, payer_client_id: null, redeemed_client_id: null, ...extra,
})

const rows = [
  voucher('used-by-name', { status: 'used', receiver_name: 'דנה לוי', payer_name: 'רחל כהן', date_ordered: '2026-06-01' }),
  voucher('paid-for-other', { status: 'cancelled', payer_name: 'דנה לוי', receiver_name: 'מאיה פיקלני', date_ordered: '2026-07-01' }),
  voucher('by-id', { receiver_client_id: '1', receiver_name: 'דנוש' }),
  voucher('redeemed', { status: 'used', redeemed_client_id: '1' }),
  voucher('self', { payer_name: 'דנה לוי', receiver_name: 'דנה לוי' }),
  voucher('archived', { receiver_name: 'דנה לוי', deleted_at: 'x' }),
  voucher('other', { receiver_name: 'רחל כהן' }),
]

describe('clientVouchers', () => {
  const mine = clientVouchers(rows, '1', clients)
  it('lists every status, linked by id or full name, newest order first, without archived ones', () => {
    expect(mine.map((v) => v.id)).toEqual(['paid-for-other', 'used-by-name', 'by-id', 'redeemed', 'self'])
  })
  it('says who a voucher is for only when this client paid for someone else', () => {
    expect(mine.map((v) => v.forName)).toEqual(['מאיה פיקלני', null, null, null, null])
  })
})
