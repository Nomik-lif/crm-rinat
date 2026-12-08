import type { LinkedVoucher } from './client-list'
import { foldedClientId, foldName, partyClientId } from './party'

type Clients = Parameters<typeof partyClientId>[2]
export type PartyRole = 'payer' | 'receiver'

/**
 * Other vouchers of the same payer or receiver, whatever their status, archived ones included, newest order first.
 * Same person means: both resolve to one client, or (for people without a client card) the same full name.
 * A first name alone is never enough.
 */
export function otherVouchers<V extends LinkedVoucher>(
  vouchers: V[], currentId: string, role: PartyRole, party: { name: string | null; clientId: string | null }, clients: Clients,
): V[] {
  const clientId = partyClientId(party.name, party.clientId, clients)
  const name = foldName(party.name ?? '')
  return vouchers
    .filter((v) => {
      if (v.id === currentId) return false
      const otherName = foldName((role === 'payer' ? v.payer_name : v.receiver_name) ?? '')
      const otherId = foldedClientId(otherName, role === 'payer' ? v.payer_client_id : v.receiver_client_id, clients)
      // Two different clients with one name stay apart
      if (clientId && otherId) return clientId === otherId
      return name.includes(' ') && otherName === name
    })
    .sort((a, b) => (b.date_ordered ?? '').localeCompare(a.date_ordered ?? ''))
}
