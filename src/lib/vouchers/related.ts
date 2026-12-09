import type { LinkedVoucher } from './client-list'
import { foldedClientId, foldName, partyClientId } from './party'

type Clients = Parameters<typeof partyClientId>[2]

/**
 * Other vouchers that involve this person, as payer or receiver, whatever their status, archived ones included,
 * newest order first. Same person means: both resolve to one client, or (for people without a client card)
 * the same full name. A first name alone is never enough.
 */
export function otherVouchers<V extends LinkedVoucher>(
  vouchers: V[], currentId: string, party: { name: string | null; clientId: string | null }, clients: Clients,
): V[] {
  const clientId = partyClientId(party.name, party.clientId, clients)
  const name = foldName(party.name ?? '')
  const samePerson = (otherParty: string | null, linkedId: string | null) => {
    const otherName = foldName(otherParty ?? '')
    const otherId = foldedClientId(otherName, linkedId, clients)
    // Two different clients with one name stay apart
    if (clientId && otherId) return clientId === otherId
    return name.includes(' ') && otherName === name
  }
  return vouchers
    .filter((v) => v.id !== currentId
      && (samePerson(v.payer_name, v.payer_client_id) || samePerson(v.receiver_name, v.receiver_client_id)))
    .sort((a, b) => (b.date_ordered ?? '').localeCompare(a.date_ordered ?? ''))
}
