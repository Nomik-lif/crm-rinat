import { describe, expect, it } from 'vitest'
import { treatmentColumns, treatmentRows, type ExportTreatment } from '../treatments/export'
import { voucherColumns, voucherRows } from '../vouchers/export'
import type { VoucherExport } from '../vouchers/export'

const treatment: ExportTreatment = {
  client_number: 7, first_name: 'דנה', last_name: 'לוי', phone: '050-1', treatment_date: '2026-03-04T22:30:00Z',
  type_name: 'שיאצו', duration_minutes: 60, price: 300, payment_method: 'cash', payer_name: null,
  voucher_number: null, notes: 'הערה', deleted_at: null,
}

describe('treatment export', () => {
  it('writes one value per column, in Israel time', () => {
    const [row] = treatmentRows([treatment])
    expect(row).toHaveLength(treatmentColumns.length)
    expect(row).toEqual([7, 'דנה', 'לוי', '050-1', '05/03/2026', '00:30', 'שיאצו', 60, 300, 'מזומן', null, null, 'הערה'])
  })
  it('leaves out archived treatments', () => {
    expect(treatmentRows([{ ...treatment, deleted_at: '2026-04-01' }])).toEqual([])
  })
})

const voucher: VoucherExport = {
  voucher_number: 'N.3', status: 'new', date_ordered: '2025-01-02', expiry_date: '2025-07-02', used_at: null,
  receiver_name: 'א', payer_name: 'ב', voucher_type: 'זוגי', amount: 500, content: null, notes: null,
  pdf_url: null, jpg_url: null, deleted_at: null,
}

describe('voucher export', () => {
  const now = new Date('2026-12-08T10:00:00Z')
  it('writes one value per column, with the status as shown on screen', () => {
    const [row] = voucherRows([voucher], now)
    expect(row).toHaveLength(voucherColumns.length)
    expect(row).toEqual(['N.3', 'פג תוקף', '02/01/2025', '02/07/2025', null, 'א', 'ב', 'זוגי', 500, null, null, null, null])
  })
  it('leaves out archived vouchers', () => {
    expect(voucherRows([{ ...voucher, deleted_at: '2026-01-01' }], now)).toEqual([])
  })
})
