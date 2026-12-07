import { describe, expect, it } from 'vitest'
import {
  averagePrice, busiestTimes, forecastNextVisit, lapsedClients, median, missingNotesThisWeek, newClientCounts,
  newVsReturning, overdueClients, paymentSplit, recentTreatments, voucherStats,
} from './insights'
import type { DashClient, DashTreatment } from './summary'
import type { VoucherListRow } from '../vouchers/list'

const now = new Date('2026-12-06T10:00:00Z') // Sunday

const client = (over: Partial<DashClient> = {}): DashClient => ({
  created_at: '2026-01-01T00:00:00Z', id: 'c1', first_name: 'דנה', last_name: 'לוי', phone: '050', birth_daymonth: null,
  is_active: true, deleted_at: null, has_questionnaire: true, import_source: null, ...over,
})
const visit = (date: string, over: Partial<DashTreatment> = {}): DashTreatment => ({
  id: `t-${date}`, client_id: 'c1', client_name: 'דנה לוי', notes: 'x', treatment_date: `${date}T09:00:00Z`, price: 250,
  payment_method: 'cash', treatment_type_id: 'a', deleted_at: null, client_is_test: false, ...over,
})
const visits = (dates: string[], over: Partial<DashTreatment> = {}) => dates.map((d) => visit(d, over))

describe('median', () => {
  it('handles odd and even lists and ignores one long break', () => {
    expect(median([30, 28, 90])).toBe(30)
    expect(median([10, 20])).toBe(15)
  })
})

describe('forecastNextVisit', () => {
  it('needs at least three visits', () => {
    expect(forecastNextVisit(['2026-01-01', '2026-02-01'])).toBeNull()
  })
  it('adds the median gap to the last visit', () => {
    // gaps 28, 28, 90 (a long break): median 28
    expect(forecastNextVisit(['2026-01-01', '2026-01-29', '2026-02-26', '2026-05-27'])).toMatchObject({
      medianGapDays: 28, expected: '2026-06-24', lastVisit: '2026-05-27',
    })
  })
})

describe('overdueClients', () => {
  const base = ['2026-08-01', '2026-08-29', '2026-09-26'] // monthly, expected 2026-10-24

  it('flags a client more than 7 days past the expected date', () => {
    const r = overdueClients(visits(base), [client()], now)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ expected: '2026-10-24', daysLate: 43 })
  })
  it('uses 10% of the gap when that is larger than a week', () => {
    // gaps of 100 days: threshold 10 days; 8 days late is not overdue, 12 is
    const long = ['2026-01-01', '2026-04-11', '2026-07-20'] // expected 2026-10-28
    expect(overdueClients(visits(long), [client()], new Date('2026-11-05T10:00:00Z'))).toHaveLength(0)
    expect(overdueClients(visits(long), [client()], new Date('2026-11-10T10:00:00Z'))).toHaveLength(1)
  })
  it('ignores clients with fewer than three visits, archived, inactive, test clients, and long-gone ones', () => {
    expect(overdueClients(visits(['2026-08-01', '2026-08-29']), [client()], now)).toHaveLength(0)
    expect(overdueClients(visits(base), [client({ deleted_at: '2026-01-01T00:00:00Z' })], now)).toHaveLength(0)
    expect(overdueClients(visits(base), [client({ is_active: false })], now)).toHaveLength(0)
    expect(overdueClients(visits(base), [client({ first_name: 'XXX_t' })], now)).toHaveLength(0)
    expect(overdueClients(visits(['2024-01-01', '2024-01-29', '2024-02-26']), [client()], now)).toHaveLength(0)
  })
})

describe('lapsedClients', () => {
  it('lists active clients last seen 3 to 6 months ago', () => {
    const rows = [...visits(['2026-08-01']), ...visits(['2026-11-20'], { client_id: 'c2' }), ...visits(['2026-02-01'], { client_id: 'c3' })]
    const r = lapsedClients(rows, [client(), client({ id: 'c2' }), client({ id: 'c3' })], now)
    expect(r.map((x) => x.client.id)).toEqual(['c1'])
  })
})

describe('client flow', () => {
  it('counts clients created this month and last month, without test clients', () => {
    const cs = [
      client({ id: 'a', created_at: '2026-12-02T10:00:00Z' }), client({ id: 'b', created_at: '2026-11-10T10:00:00Z' }),
      client({ id: 'c', created_at: '2026-12-03T10:00:00Z', first_name: 'XXX_x' }),
    ]
    expect(newClientCounts(cs, now)).toEqual({ thisMonth: 1, lastMonth: 1 })
  })
  it('splits this month into first visits and returning clients', () => {
    const rows = [...visits(['2026-12-02']), ...visits(['2026-10-01', '2026-12-03'], { client_id: 'c2' })]
    expect(newVsReturning(rows, now)).toEqual({ fresh: 1, returning: 1 })
  })
})

describe('treatment statistics', () => {
  it('splits this month by payment method', () => {
    const rows = [...visits(['2026-12-01', '2026-12-02']), ...visits(['2026-12-03'], { payment_method: 'bit' }), ...visits(['2026-11-03'])]
    expect(paymentSplit(rows, now)).toEqual([{ method: 'cash', count: 2 }, { method: 'bit', count: 1 }])
  })
  it('finds the busiest weekday and hour', () => {
    // 2026-12-02 is a Wednesday (3); 09:00Z is 11:00 in Jerusalem in winter
    const r = busiestTimes(visits(['2026-12-02', '2026-12-09']))
    expect(r.weekdays[3]).toBe(2)
    expect(r.topHours[0]).toEqual({ hour: 11, count: 2 })
  })
  it('averages prices this month against last month', () => {
    const rows = [...visits(['2026-12-01'], { price: 200 }), ...visits(['2026-12-02'], { price: 300 }), ...visits(['2026-11-02'], { price: 100 })]
    expect(averagePrice(rows, now)).toEqual({ thisMonth: 250, lastMonth: 100 })
    expect(averagePrice([], now)).toEqual({ thisMonth: null, lastMonth: null })
  })
  it('lists recent treatments and those without notes in the last 7 days', () => {
    const rows = [visit('2026-12-05', { notes: null }), visit('2026-12-04', { notes: '  ' }), visit('2026-12-03'), visit('2026-11-20', { notes: null })]
    expect(recentTreatments(rows, 2).map((t) => t.id)).toEqual(['t-2026-12-05', 't-2026-12-04'])
    expect(missingNotesThisWeek(rows, now).map((t) => t.id)).toEqual(['t-2026-12-05', 't-2026-12-04'])
  })
})

describe('voucherStats', () => {
  const v = (over: Partial<VoucherListRow>): VoucherListRow => ({
    id: 'v', voucher_number: 'N.1', status: 'new', version: 1, version_count: 1, receiver_name: null, payer_name: null, voucher_type: null,
    amount: 300, expiry_date: '2027-01-01', date_ordered: '2026-12-01', notes: null, deleted_at: null, used_at: null, ...over,
  })
  it('counts active vouchers, their value, and this month\'s issued', () => {
    const rows = [v({ id: '1' }), v({ id: '2', expiry_date: '2026-01-01' }), v({ id: '3', status: 'used' }), v({ id: '4', date_ordered: '2026-10-01', amount: null })]
    expect(voucherStats(rows, now)).toEqual({ activeCount: 2, activeValue: 300, issuedThisMonth: 3 })
  })
})

describe('imported clients and the new-client count', () => {
  it('does not count imported clients as new', () => {
    const imported = client({ created_at: '2026-12-02T10:00:00Z', import_source: 'legacy_onboarding' })
    expect(newClientCounts([imported], now)).toEqual({ thisMonth: 0, lastMonth: 0 })
  })
})
