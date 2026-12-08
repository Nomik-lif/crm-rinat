import { describe, expect, it } from 'vitest'
import { emptyTreatmentFilter, filterTreatments, type TreatmentFilter, type TreatmentListRow } from './list'

const now = new Date('2026-12-06T10:00:00Z')
const DAY = 24 * 3_600_000
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString()

const row = (over: Partial<TreatmentListRow> = {}): TreatmentListRow => ({
  id: 'r1', client_id: 'c1', treatment_date: '2026-12-01T08:00:00Z', price: 280, payment_method: 'cash',
  notes: 'כאב גב', deleted_at: null, treatment_type_id: 't1', type_name: "שיאצו (60 דק')",
  client_first_name: 'XXX_דנה', client_last_name: 'לוי', client_alternative_names: [], client_phone: '0501234567', client_number: 2,
  client_deleted_at: null, ...over,
})
const run = (rows: TreatmentListRow[], f: Partial<TreatmentFilter> = {}) =>
  filterTreatments(rows, { ...emptyTreatmentFilter, ...f }, now)
const ids = (rows: TreatmentListRow[]) => rows.map((r) => r.id)

describe('filterTreatments search', () => {
  it('finds a client name in either order, and blank search returns all', () => {
    expect(run([row()], { q: 'XXX_דנה לוי' })).toHaveLength(1)
    expect(run([row()], { q: 'לוי XXX_דנה' })).toHaveLength(1)
    expect(run([row()], { q: '  ' })).toHaveLength(1)
  })
  it('needs every word to match', () => expect(run([row()], { q: 'דנה כוסות' })).toHaveLength(0))
  it.each(['050-123 4567', '0501234567', '+972501234567'])('finds a phone typed as %s', (q) =>
    expect(run([row()], { q })).toHaveLength(1))
  it('ignores digit strings shorter than 3', () => expect(run([row()], { q: '05' })).toHaveLength(0))
  it('finds type name and notes', () => {
    expect(run([row()], { q: 'שיאצו' })).toHaveLength(1)
    expect(run([row()], { q: 'כאב' })).toHaveLength(1)
  })
  it('special characters do not crash', () => expect(run([row()], { q: '(*\\' })).toEqual([]))
})

describe('filterTreatments filters', () => {
  it('payment and type', () => {
    expect(run([row()], { payment: 'cash' })).toHaveLength(1)
    expect(run([row()], { payment: 'bit' })).toHaveLength(0)
    expect(run([row()], { typeId: 't1' })).toHaveLength(1)
    expect(run([row()], { typeId: 't2' })).toHaveLength(0)
  })
  it('date ranges at their boundaries', () => {
    const rows = [
      row({ id: 'a6', treatment_date: ago(6 * DAY) }),
      row({ id: 'a7', treatment_date: ago(7 * DAY) }),
      row({ id: 'a7m', treatment_date: ago(7 * DAY + 60_000) }),
      row({ id: 'a30', treatment_date: ago(30 * DAY) }),
      row({ id: 'a30m', treatment_date: ago(30 * DAY + 60_000) }),
      row({ id: 'a90', treatment_date: ago(90 * DAY) }),
      row({ id: 'a90m', treatment_date: ago(90 * DAY + 60_000) }),
      row({ id: 'future', treatment_date: ago(-DAY) }),
    ]
    expect(ids(run(rows, { range: '7d' })).sort()).toEqual(['a6', 'a7', 'future'])
    expect(ids(run(rows, { range: '30d' })).sort()).toEqual(['a30', 'a6', 'a7', 'a7m', 'future'])
    expect(ids(run(rows, { range: '31-90d' })).sort()).toEqual(['a30m', 'a90'])
    expect(run(rows, { range: 'all' })).toHaveLength(8)
  })
  it('archive flag', () => {
    const archived = row({ id: 'x', deleted_at: '2026-12-05T08:00:00Z' })
    expect(run([archived])).toHaveLength(0)
    expect(run([archived], { archived: 'with' })).toHaveLength(1)
    expect(ids(run([archived, row({ id: 'live' })], { archived: 'only' }))).toEqual(['x'])
    expect(run([row({ client_deleted_at: '2026-12-05T08:00:00Z' })])).toHaveLength(1)
  })
  it('newest first', () => {
    const rows = [row({ id: 'old', treatment_date: ago(5 * DAY) }), row({ id: 'new', treatment_date: ago(DAY) })]
    expect(ids(run(rows))).toEqual(['new', 'old'])
  })
})
