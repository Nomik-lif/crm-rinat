import { inScope, type Scope } from '../filters/scope'

export type ClientSummary = {
  id: string
  client_number: number
  first_name: string
  last_name: string
  phone: string | null
  phone2?: string | null
  gender: string
  deleted_at: string | null
  alternative_names: string[]
  import_source: string | null
  photo_token?: string | null
}

export type ClientFilter = { q: string; archived: Scope }

/** Both numbers of a client, normalized, without empty ones. */
const phonesOf = (c: ClientSummary) => [c.phone, c.phone2 ?? null].map(normalizePhone).filter(Boolean)

/** Digits only, with the Israeli country code folded to a leading 0. */
export function normalizePhone(phone: string | null): string {
  // Also accepts the 00972 form and a redundant 0 after the country code
  return (phone ?? '').replace(/\D/g, '').replace(/^(00)?9720?/, '0')
}

const fold = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')

function matches(client: ClientSummary, query: string): boolean {
  const last = fold(client.last_name)
  // The formal first name and every informal one, each also searchable together with the last name
  const firsts = [client.first_name, ...client.alternative_names].map(fold)
  if (firsts.some((first) => `${first} ${last}`.includes(query) || `${last} ${first}`.includes(query))) return true
  if (!/^[\d\s+\-()]+$/.test(query)) return false
  if (query === String(client.client_number)) return true
  const digits = normalizePhone(query)
  // Short digit strings would match almost every phone
  return digits.length >= 3 && phonesOf(client).some((p) => p.includes(digits))
}

/**
 * Applies search text and visibility flags in memory, so typed text never reaches a database query.
 * Archived clients are shown only when the archive filter asks.
 */
export function filterClients(all: ClientSummary[], opts: ClientFilter): ClientSummary[] {
  const query = fold(opts.q)
  return all
    .filter((c) => inScope(c.deleted_at !== null, opts.archived))
    .filter((c) => !query || matches(c, query))
    .sort((a, b) =>
      `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`, 'he')
    )
}

function bigrams(value: string): string[] {
  return Array.from({ length: Math.max(value.length - 1, 0) }, (_, i) => value.slice(i, i + 2))
}

/** Dice coefficient over letter pairs: 1 is identical, 0 shares nothing. */
function similarity(a: string, b: string): number {
  if (a === b) return 1
  const left = bigrams(a)
  const right = bigrams(b)
  const total = left.length + right.length
  if (!total) return 0
  let shared = 0
  for (const pair of left) {
    const i = right.indexOf(pair)
    if (i >= 0) {
      shared++
      right.splice(i, 1)
    }
  }
  return (2 * shared) / total
}

/** True when one of these clients has this phone; an empty phone never counts. */
export function samePhone(clients: ClientSummary[], phone: string): boolean {
  const wanted = normalizePhone(phone)
  return wanted !== '' && clients.some((c) => phonesOf(c).includes(wanted))
}

/** Possible duplicates of a new client, across every state. Suggestions only. */
export function findSimilar(
  all: ClientSummary[],
  input: { first_name: string; last_name: string; phone: string; phone2?: string },
  excludeId?: string
): ClientSummary[] {
  const phones = [input.phone, input.phone2 ?? ''].map(normalizePhone).filter(Boolean)
  const sharesPhone = (c: ClientSummary) => phones.some((p) => phonesOf(c).includes(p))
  const first = fold(input.first_name)
  const last = fold(input.last_name)
  return all
    .filter((c) => {
      if (c.id === excludeId) return false
      if (sharesPhone(c)) return true
      if (!first || !last) return false
      const names = [c.first_name, ...c.alternative_names].map((n) => fold(`${n} ${c.last_name}`))
      return names.some(
        (name) => Math.max(similarity(name, `${first} ${last}`), similarity(name, `${last} ${first}`)) >= 0.7
      )
    })
    // Phone matches first, so the limit never drops them
    .sort((a, b) => Number(sharesPhone(b)) - Number(sharesPhone(a)))
    .slice(0, 5)
}
