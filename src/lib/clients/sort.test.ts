import { describe, expect, it } from 'vitest'
import { sortClients } from './sort'
import type { ClientSummary } from './search'

const c = (id: string, first_name: string, last_name: string): ClientSummary => ({
  id, client_number: 1, first_name, last_name, phone: null, gender: 'female', is_active: true, deleted_at: null,
  alternative_names: [], import_source: null,
})
const all = [c('1', 'גלית', 'אבן'), c('2', 'אביגיל', '(כרמל)'), c('3', 'בתיה', 'תמר'), c('4', 'אביגיל', 'ברק')]
const ids = (list: ClientSummary[]) => list.map((x) => x.id)

describe('sortClients', () => {
  it('sorts by first name, then last name', () => {
    expect(ids(sortClients(all, 'first', {}))).toEqual(['4', '2', '3', '1'])
  })
  it('sorts by last name, ignoring a leading bracket', () => {
    expect(ids(sortClients(all, 'last', {}))).toEqual(['1', '4', '2', '3'])
  })
  it('sorts by latest treatment, newest first, with never-treated clients last by name', () => {
    const lastVisits = { '1': '2026-01-05T10:00:00Z', '3': '2026-03-01T10:00:00Z' }
    expect(ids(sortClients(all, 'recent', lastVisits))).toEqual(['3', '1', '4', '2'])
  })
  it('does not change the list it was given', () => {
    const before = ids(all)
    sortClients(all, 'last', {})
    expect(ids(all)).toEqual(before)
  })
})
