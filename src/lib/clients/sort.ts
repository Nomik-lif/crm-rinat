import type { ClientSummary } from './search'

export type ClientSort = 'first' | 'last' | 'recent'

export const clientSortLabels: Record<ClientSort, string> = { first: 'שם פרטי', last: 'שם משפחה', recent: 'לאחרונה' }

// Brackets are ignored so that "(כרמל)" files under כ, not at the top
const key = (value: string) => value.replace(/[()]/g, '').trim()
const compare = (a: string, b: string) => key(a).localeCompare(key(b), 'he')

const byFirst = (a: ClientSummary, b: ClientSummary) => compare(a.first_name, b.first_name) || compare(a.last_name, b.last_name)
const byLast = (a: ClientSummary, b: ClientSummary) => compare(a.last_name, b.last_name) || compare(a.first_name, b.first_name)

/**
 * Orders the client list. `lastVisits` maps client id to the ISO date of the latest treatment;
 * clients never treated go last in the "recent" order, by name.
 */
export function sortClients(list: ClientSummary[], sort: ClientSort, lastVisits: Record<string, string>): ClientSummary[] {
  const visit = (c: ClientSummary) => (lastVisits[c.id] ? Date.parse(lastVisits[c.id]) : 0)
  const order = sort === 'last' ? byLast : sort === 'recent' ? (a: ClientSummary, b: ClientSummary) => visit(b) - visit(a) || byFirst(a, b) : byFirst
  return list.slice().sort(order)
}
