import { describe, expect, it } from 'vitest'
import { planReceipts, planRedemptions, type ReceiptRow } from './receipts'

const clients = [
  { id: 'a', name: 'דנה לוי', legacy_ref: 'דנה לוי' },
  { id: 'b', name: 'רון כהן', legacy_ref: null },
]
const row = (over: Partial<ReceiptRow> = {}): ReceiptRow => ({
  row: 2, receipt: '1/10', date: '5/1/2026', payer: 'דנה לוי', amount: 300, kind: 'עיסוי', qty: 1, note: '', voucher: '', ...over,
})
const plan = (r: ReceiptRow, d: Parameters<typeof planReceipts>[2] = {}) => planReceipts([r], clients, d)

describe('planReceipts', () => {
  it('turns a paid session into a treatment at noon Israel time, with no payment method', () => {
    expect(plan(row()).treatments[0]).toMatchObject({
      legacy_ref: 'receipt:1/10', client_id: 'a', treatment_date: '2026-01-05T10:00:00.000Z', price: 300,
      payment_method: null, type: 'massage', payer_name: null, notes: 'קבלה 1/10',
    })
  })
  it('resolves another spelling through the aliases', () => {
    const r = plan(row({ payer: 'דנה לוי-כץ', kind: 'שיאצו' }), { aliases: { 'דנה לוי-כץ': 'דנה לוי' } })
    expect(r.treatments[0]).toMatchObject({ client_id: 'a', type: 'shiatsu' })
  })
  it('skips and reports a name that matches no client', () => {
    const r = plan(row({ payer: 'לא ידועה' }))
    expect(r.treatments).toEqual([])
    expect(r.skipped).toMatchObject([{ row: 2, who: 'לא ידועה' }])
  })
  it('records a treatment for someone else under them, keeping who paid', () => {
    const r = plan(row(), { rows: { '2': { client: 'רון כהן' } } })
    expect(r.treatments[0]).toMatchObject({ client_id: 'b', payer_client_id: 'a', payer_name: 'דנה לוי' })
  })
  it('records a payer named in the decision', () => {
    const r = plan(row(), { rows: { '2': { payer: 'רון כהן' } } })
    expect(r.treatments[0]).toMatchObject({ client_id: 'a', payer_client_id: 'b', payer_name: 'רון כהן' })
  })
  it('keeps the whole amount on one treatment and notes how many it paid for', () => {
    const r = plan(row({ qty: 5, amount: 750, note: 'סדרה' }))
    expect(r.treatments).toHaveLength(1)
    expect(r.treatments[0]).toMatchObject({ price: 750, notes: 'קבלה 1/10 · סדרה · תשלום אחד עבור 5 טיפולים' })
  })
  it('counts a voucher sale without creating a treatment, unless the decision says it holds one', () => {
    const sale = row({ kind: 'שובר', qty: 2, amount: 570 })
    expect(plan(sale)).toMatchObject({ treatments: [], voucherSales: 1 })
    const r = plan(sale, { rows: { '2': { treatment: true, price: null } } })
    expect(r.treatments[0]).toMatchObject({ price: null, type: 'general', notes: 'קבלה 1/10' })
  })
  it('uses the treatment date from the decision', () => {
    expect(plan(row(), { rows: { '2': { date: '4/1/2026' } } }).treatments[0].treatment_date).toBe('2026-01-04T10:00:00.000Z')
  })
  it('refuses a decision for a row that is not in the file', () => {
    expect(() => plan(row(), { rows: { '9': { skip: 'x' } } })).toThrow('9')
  })
})

describe('planRedemptions', () => {
  const voucher = { id: 'v', number: 'N.1', used_on: '2026-04-01', amount: 250 }
  it('creates a voucher-paid treatment on the day the voucher was used', () => {
    const r = planRedemptions([voucher], clients, { redemptions: { 'N.1': 'רון כהן' } })
    expect(r.treatments[0]).toMatchObject({
      legacy_ref: 'voucher:N.1', client_id: 'b', treatment_date: '2026-04-01T09:00:00.000Z', price: 250,
      payment_method: 'voucher', voucher_id: 'v', type: 'general',
    })
  })
  it('skips a voucher whose client is not decided', () => {
    expect(planRedemptions([voucher], clients, {}).skipped).toMatchObject([{ who: 'N.1' }])
  })
})
