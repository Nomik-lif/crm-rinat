import type { ClientSummary } from '../clients/search'

type Candidate = Pick<ClientSummary, 'id' | 'first_name' | 'last_name' | 'alternative_names' | 'deleted_at'>

// Apostrophes are typed inconsistently in Hebrew names
export const foldName = (value: string) => value.replace(/['’׳`"]/g, '').trim().toLowerCase().replace(/\s+/g, ' ')

/**
 * The client a voucher's receiver or payer name stands for, so the name can link to their card.
 * The stored link wins. Otherwise (imported vouchers hold only text) the name must be a full name of
 * exactly one client who is not archived: a first name or nickname alone is never enough.
 * This only affects the link on screen; nothing is written back.
 */
export function partyClientId(name: string | null, clientId: string | null, clients: Candidate[]): string | null {
  if (clientId) return clientId
  const wanted = foldName(name ?? '')
  if (!wanted.includes(' ')) return null
  const found = clients.filter((c) => {
    if (c.deleted_at) return false
    const full = [c.first_name, ...c.alternative_names].map((first) => `${first} ${c.last_name}`)
    return full.concat(c.alternative_names).some((candidate) => foldName(candidate) === wanted)
  })
  return found.length === 1 ? found[0].id : null
}
