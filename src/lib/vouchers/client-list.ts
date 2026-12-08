import type { VoucherListRow } from './list'
import { partyClientId } from './party'

/** The latest version of a voucher, with its client links. */
export type LinkedVoucher = VoucherListRow & {
  receiver_client_id: string | null
  payer_client_id: string | null
  redeemed_client_id: string | null
}

type Clients = Parameters<typeof partyClientId>[2]

/**
 * Every voucher a client is connected to (receiver, payer or redeemer), whatever its status, newest order
 * first. Connected means linked by id, or (imported vouchers hold only text) named in full: the same rule
 * that turns the name on the voucher card into a link. `forName` is set when the client paid for someone else.
 */
export function clientVouchers<V extends LinkedVoucher>(vouchers: V[], clientId: string, clients: Clients): (V & { forName: string | null })[] {
  return vouchers
    .filter((v) => !v.deleted_at)
    .map((v) => {
      const payer = partyClientId(v.payer_name, v.payer_client_id, clients) === clientId
      const receiver = partyClientId(v.receiver_name, v.receiver_client_id, clients) === clientId
      const linked = payer || receiver || v.redeemed_client_id === clientId
      return { linked, row: { ...v, forName: payer && !receiver ? v.receiver_name : null } }
    })
    .filter((v) => v.linked)
    .map((v) => v.row)
    .sort((a, b) => (b.date_ordered ?? '').localeCompare(a.date_ordered ?? ''))
}
