import { describe, expect, it } from 'vitest'
import { returningClients } from './insights'
import type { DashClient, DashTreatment } from './summary'

const now = new Date('2026-12-06T10:00:00Z')
const client = (id: string): DashClient => ({
  id, first_name: id, last_name: 'x', phone: null, birth_daymonth: null, deleted_at: null,
  created_at: '2026-01-01T00:00:00Z', has_questionnaire: true, import_source: null,
})
const visits = (client_id: string, dates: string[]): DashTreatment[] => dates.map((d, i) => ({
  id: `${client_id}${i}`, client_id, client_name: client_id, notes: null, treatment_date: `${d}T08:00:00Z`, price: 250,
  payment_method: 'bit', treatment_type_id: null, deleted_at: null, client_is_test: false,
}))

describe('returningClients', () => {
  const rows = [
    ...visits('late', ['2026-07-01', '2026-07-29', '2026-08-26', '2026-09-23']), // expected 21/10
    ...visits('soon', ['2026-09-17', '2026-10-15', '2026-11-12', '2026-11-12', '2026-12-04']), // expected 1/1/2027
    ...visits('week', ['2026-09-14', '2026-10-12', '2026-11-09', '2026-11-14']),
    ...visits('far', ['2026-08-30', '2026-09-29', '2026-10-29', '2026-11-28']), // expected 28/12
    ...visits('three', ['2026-07-01', '2026-07-29', '2026-08-26']),
  ]
  const clients = ['late', 'soon', 'week', 'far', 'three'].map(client)
  const found = returningClients(rows, clients, now)

  it('lists late clients and those expected within 7 days, nearest first', () => {
    expect(found.map((r) => r.client.id)).toEqual(['week', 'late'])
    expect(found[0].daysLate).toBeLessThanOrEqual(0)
  })
  it('needs 4 visit days, and leaves out those expected later', () => {
    expect(found.map((r) => r.client.id)).not.toContain('three')
    expect(found.map((r) => r.client.id)).not.toContain('far')
  })
})
