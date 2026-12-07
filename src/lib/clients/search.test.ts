import { describe, expect, it } from 'vitest'
import { filterClients, findSimilar, normalizePhone, samePhone, type ClientSummary } from './search'

let n = 0
const c = (first_name: string, last_name: string, over: Partial<ClientSummary> = {}): ClientSummary => ({
  id: String(++n), client_number: n, first_name, last_name, phone: null, alternative_names: [], import_source: null,
  gender: 'female', is_active: true, deleted_at: null, ...over,
})
const dana = c('דנה', 'לוי', { phone: '050-123 4567' })
const idle = c('נועה', 'כהן', { is_active: false })
const gone = c('מאיה', 'ברק', { deleted_at: '2026-01-01' })
const goneIdle = c('רות', 'אלון', { is_active: false, deleted_at: '2026-01-01' })
const all = [dana, idle, gone, goneIdle]
const ids = (q: string, includeInactive = false, includeArchived = false) =>
  filterClients(all, { q, includeInactive, includeArchived }).map((x) => x.id).sort()

describe('filterClients', () => {
  it('hides inactive and archived by default; flags add them', () => {
    expect(ids('')).toEqual([dana.id])
    expect(ids('', true)).toEqual([dana.id, idle.id].sort())
    expect(ids('', false, true)).toEqual([dana.id, gone.id, goneIdle.id].sort())
  })
  it('matches name, full name, number and partial phone', () => {
    for (const q of ['דנה', 'לוי', 'דנה לוי', 'לוי דנה', String(dana.client_number), '1234'])
      expect(ids(q), q).toEqual([dana.id])
  })
  it('matches the same phone typed differently', () => {
    for (const q of ['050-123 4567', '0501234567', '+972501234567'])
      expect(ids(q), q).toEqual([dana.id])
    expect(normalizePhone('+972-50-1234567')).toBe('0501234567')
  })
  it.each([' +972-54-6722 509', '054-67225 09', '054,672,2509', '+972-054-6722509', '00972546722509'])(
    'reads %s as 0546722509', (p) => expect(normalizePhone(p)).toBe('0546722509'))
  it('treats punctuation as text', () => expect(ids('%,()')).toEqual([]))
})

describe('findSimilar', () => {
  const input = (first_name: string, last_name: string, phone = '') => ({ first_name, last_name, phone })
  it('matches names in both orders and equal phones', () => {
    expect(findSimilar(all, input('דנה', 'לוי'))).toEqual([dana])
    expect(findSimilar(all, input('לוי', 'דנה'))).toEqual([dana])
    expect(findSimilar(all, input('אחרת', 'לגמרי', '+972501234567'))).toEqual([dana])
  })
  it('does not match empty phones', () => expect(findSimilar(all, input('שירה', 'מזרחי'))).toEqual([]))
  it('leaves out the client being edited', () =>
    expect(findSimilar(all, input('דנה', 'לוי', '0501234567'), dana.id)).toEqual([]))
  it('flags only a non-empty phone that another client has', () => {
    expect(samePhone(all, '+972501234567')).toBe(true)
    expect(samePhone(all, '0500000000')).toBe(false)
    expect(samePhone(all, '')).toBe(false)
  })
  it('keeps a phone match ahead of the five-result limit', () => {
    const namesakes = Array.from({ length: 5 }, () => c('טל', 'שחר'))
    const owner = c('אחרת', 'לגמרי', { phone: '0521111111' })
    expect(findSimilar([...namesakes, owner], input('טל', 'שחר', '0521111111'))[0]).toEqual(owner)
  })
  it('includes archived', () => expect(findSimilar(all, input('מאיה', 'ברק'))).toEqual([gone]))
})

describe('alternative names', () => {
  const nick = c('XXX_שמואל', 'גלעד', { alternative_names: ['שי', 'שמוליק'] })
  const search = (q: string) => filterClients([nick], { q, includeInactive: false, includeArchived: false })
  it('are found alone or together with the last name', () => {
    expect(search('שמוליק')).toEqual([nick])
    expect(search('שי גלעד')).toEqual([nick])
    expect(search('גלעד שי')).toEqual([nick])
    expect(search('דנה')).toEqual([])
  })
  it('count for duplicate suggestions', () => {
    expect(findSimilar([nick], { first_name: 'שמוליק', last_name: 'גלעד', phone: '' })).toEqual([nick])
  })
})
