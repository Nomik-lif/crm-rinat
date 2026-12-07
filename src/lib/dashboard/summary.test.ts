import { describe, expect, it } from 'vitest'
import {
  birthdaysThisWeek, expiringVouchers, incomeByMonth, isTestClient, missingPhone, missingQuestionnaire, treatmentsByType,
  type DashClient, type DashTreatment,
} from './summary'
import type { VoucherListRow } from '../vouchers/list'

// A Sunday noon in Jerusalem
const now = new Date('2026-12-06T10:00:00Z')

const client = (over: Partial<DashClient>): DashClient => ({
  created_at: '2026-01-01T00:00:00Z', id: 'c1', first_name: 'דנה', last_name: 'לוי', phone: '0501234567', birth_daymonth: null,
  is_active: true, deleted_at: null, has_questionnaire: true, import_source: null, ...over,
})

describe('isTestClient', () => {
  it('detects the XXX_ prefix', () => {
    expect(isTestClient(client({ first_name: 'XXX_בדיקה' }))).toBe(true)
    expect(isTestClient(client({}))).toBe(false)
  })
})

describe('birthdaysThisWeek', () => {
  it('lists birthdays from today through the next 6 days, soonest first, across a year end', () => {
    const dec28 = new Date('2026-12-28T10:00:00Z')
    const list = birthdaysThisWeek(
      [client({ id: 'a', birth_daymonth: '02/01' }), client({ id: 'b', birth_daymonth: '28/12' }), client({ id: 'c', birth_daymonth: '15/01' })],
      dec28,
    )
    expect(list.map((c) => c.id)).toEqual(['b', 'a'])
  })
  it('skips archived, inactive and test clients and clients without a birthday', () => {
    const list = birthdaysThisWeek(
      [
        client({ id: 'a', birth_daymonth: '06/12', deleted_at: '2026-01-01T00:00:00Z' }),
        client({ id: 'b', birth_daymonth: '06/12', is_active: false }),
        client({ id: 'c', birth_daymonth: '06/12', first_name: 'XXX_x' }),
        client({ id: 'd', birth_daymonth: null }),
        client({ id: 'e', birth_daymonth: '07/12' }),
      ],
      now,
    )
    expect(list.map((c) => c.id)).toEqual(['e'])
  })
})

describe('missingPhone', () => {
  it('lists active real clients without a phone', () => {
    const list = missingPhone([client({ id: 'a', phone: null }), client({ id: 'b', phone: '  ' }), client({ id: 'c' }), client({ id: 'd', phone: null, first_name: 'XXX_t' })])
    expect(list.map((c) => c.id)).toEqual(['a', 'b'])
  })
})

const voucher = (over: Partial<VoucherListRow>): VoucherListRow => ({
  id: 'v', voucher_number: 'N.1', status: 'new', version: 1, version_count: 1, receiver_name: 'x', payer_name: null,
  voucher_type: null, amount: null, expiry_date: '2027-01-01', date_ordered: null, notes: null, deleted_at: null, used_at: null, ...over,
})

describe('expiringVouchers', () => {
  it('counts new vouchers expiring within 7 and 30 days, and the ones already expired', () => {
    const rows = [
      voucher({ id: '1', expiry_date: '2026-12-10' }), // 4 days
      voucher({ id: '2', expiry_date: '2026-12-25' }), // 19 days
      voucher({ id: '3', expiry_date: '2027-03-01' }), // later
      voucher({ id: '4', expiry_date: '2026-12-01' }), // expired
      voucher({ id: '5', expiry_date: '2026-12-09', status: 'used' }),
      voucher({ id: '6', expiry_date: '2026-12-09', deleted_at: '2026-01-01T00:00:00Z' }),
    ]
    const r = expiringVouchers(rows, now)
    expect(r.within7.map((v) => v.id)).toEqual(['1'])
    expect(r.within30.map((v) => v.id)).toEqual(['1', '2'])
    expect(r.expired.map((v) => v.id)).toEqual(['4'])
  })
  it('judges a voucher by its latest version only', () => {
    const rows = [
      voucher({ id: '1', version: 1, version_count: 2, expiry_date: '2026-12-07' }),
      voucher({ id: '1', version: 2, version_count: 2, expiry_date: '2027-06-01' }),
    ]
    expect(expiringVouchers(rows, now).within7).toEqual([])
  })
})

const t = (over: Partial<DashTreatment>): DashTreatment => ({
  id: 't', client_id: 'c1', client_name: 'דנה לוי', notes: null, treatment_date: '2026-12-02T09:00:00Z', price: 250, payment_method: 'cash', treatment_type_id: 'a', deleted_at: null, client_is_test: false, ...over,
})

describe('incomeByMonth', () => {
  it('sums paid treatments per month for the last months, oldest first, with zero months included', () => {
    const rows = [
      t({ price: 250 }),
      t({ price: 300, treatment_date: '2026-12-03T09:00:00Z', payment_method: 'bit' }),
      t({ price: 200, treatment_date: '2026-10-05T09:00:00Z' }),
      t({ price: 999, payment_method: 'voucher' }), // paid earlier through the voucher
      t({ price: 999, deleted_at: '2026-12-04T00:00:00Z' }),
      t({ price: 999, client_is_test: true }),
    ]
    expect(incomeByMonth(rows, now, 3)).toEqual([
      { month: '2026-10', income: 200 },
      { month: '2026-11', income: 0 },
      { month: '2026-12', income: 550 },
    ])
  })
})

describe('treatmentsByType', () => {
  it('counts this month by type, biggest first, ignoring archived and test treatments', () => {
    const rows = [
      t({ treatment_type_id: 'a' }), t({ treatment_type_id: 'a' }), t({ treatment_type_id: 'b' }),
      t({ treatment_type_id: 'a', treatment_date: '2026-11-20T09:00:00Z' }),
      t({ treatment_type_id: 'b', deleted_at: '2026-12-04T00:00:00Z' }),
    ]
    expect(treatmentsByType(rows, now)).toEqual([
      { typeId: 'a', count: 2 },
      { typeId: 'b', count: 1 },
    ])
  })
})

describe('imported clients', () => {
  it('raise no missing-detail reminders', () => {
    const legacy = client({ phone: null, has_questionnaire: false, import_source: 'legacy_onboarding' })
    expect(missingPhone([legacy])).toEqual([])
    expect(missingQuestionnaire([legacy])).toEqual([])
  })
})
