import type { ClientSummary } from '../clients/search'

type Candidate = Pick<ClientSummary, 'id' | 'first_name' | 'last_name' | 'alternative_names' | 'deleted_at'>

// Apostrophes are typed inconsistently in Hebrew names
export const foldName = (value: string) => value.replace(/['’׳`"]/g, '').trim().toLowerCase().replace(/\s+/g, ' ')

// One lookup per client list: a page matches hundreds of voucher names against the same list
const lookups = new WeakMap<Candidate[], Map<string, string | null>>()

/** Every full name a client is known by, mapped to that client, or to null when two clients share it. */
function nameLookup(clients: Candidate[]): Map<string, string | null> {
  let lookup = lookups.get(clients)
  if (lookup) return lookup
  lookup = new Map()
  for (const c of clients) {
    if (c.deleted_at) continue
    const others = c.alternative_names
    const full = [c.first_name, ...others].map((first) => `${first} ${c.last_name}`)
    for (const name of full.concat(others)) {
      const key = foldName(name)
      const taken = lookup.get(key)
      lookup.set(key, taken === undefined || taken === c.id ? c.id : null)
    }
  }
  lookups.set(clients, lookup)
  return lookup
}

/** Same rule as partyClientId, for a name that is already folded. */
export function foldedClientId(folded: string, clientId: string | null, clients: Candidate[]): string | null {
  if (clientId) return clientId
  if (!folded.includes(' ')) return null
  return nameLookup(clients).get(folded) ?? null
}

/**
 * The client a voucher's receiver or payer name stands for, so the name can link to their card.
 * The stored link wins. Otherwise (imported vouchers hold only text) the name must be a full name of
 * exactly one client who is not archived: a first name or nickname alone is never enough.
 * This only affects the link on screen; nothing is written back.
 * The client list must not be changed after it was first passed in.
 */
export function partyClientId(name: string | null, clientId: string | null, clients: Candidate[]): string | null {
  return clientId || foldedClientId(foldName(name ?? ''), null, clients)
}
