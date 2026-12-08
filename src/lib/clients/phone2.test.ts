import { describe, expect, it } from 'vitest'
import { missingPhone, type DashClient } from '../dashboard/summary'
import { busiestTimes } from '../dashboard/insights'
import type { DashTreatment } from '../dashboard/summary'
import { filterClients, findSimilar, samePhone, type ClientSummary } from './search'
import { emptyClientForm, parseClientForm } from './validation'

const client: ClientSummary = {
  id: '1', client_number: 1, first_name: 'דנה', last_name: 'לוי', phone: null, phone2: '052-765 4321',
  gender: 'female', deleted_at: null, alternative_names: [], import_source: null,
}

describe('second phone', () => {
  it('is trimmed and saved like the first, empty meaning none', () => {
    const filled = parseClientForm({ ...emptyClientForm, first_name: 'א', last_name: 'ב', phone2: ' 052-1111111 ' })
    expect(filled.ok && filled.data.phone2).toBe('052-1111111')
    const empty = parseClientForm({ ...emptyClientForm, first_name: 'א', last_name: 'ב' })
    expect(empty.ok && empty.data.phone2).toBeNull()
  })
  it('is found by search, in any spelling', () => {
    expect(filterClients([client], { q: '+972527654321', includeArchived: false })).toHaveLength(1)
  })
  it('counts as the same phone for duplicate warnings, from either field', () => {
    expect(samePhone([client], '0527654321')).toBe(true)
    expect(findSimilar([client], { first_name: '', last_name: '', phone: '0527654321' })).toHaveLength(1)
    expect(findSimilar([client], { first_name: '', last_name: '', phone: '', phone2: '0527654321' })).toHaveLength(1)
  })
  it('is enough for the card not to be missing a phone', () => {
    const dash: DashClient = {
      id: '1', first_name: 'דנה', last_name: 'לוי', phone: null, phone2: '0527654321', birth_daymonth: null,
      deleted_at: null, created_at: '2026-01-01T00:00:00Z', import_source: null, has_questionnaire: true,
    }
    expect(missingPhone([dash])).toEqual([])
  })
})

describe('busiest hours', () => {
  const at = (iso: string, imported: boolean): DashTreatment => ({
    id: iso, client_id: 'c', client_name: 'x', notes: null, treatment_date: iso, price: null, payment_method: null,
    treatment_type_id: null, deleted_at: null, client_is_test: false, imported,
  })
  it('skips imported treatments at the 12:00 default, but keeps their weekday', () => {
    // 10:00 UTC in December is 12:00 in Israel
    const r = busiestTimes([at('2026-12-02T10:00:00Z', true), at('2026-12-09T10:00:00Z', false), at('2026-12-16T07:00:00Z', true)])
    expect(r.topHours).toEqual([{ hour: 9, count: 1 }, { hour: 12, count: 1 }])
    expect(r.weekdays[3]).toBe(3)
  })
})
