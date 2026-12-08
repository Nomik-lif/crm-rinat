// "Back to where I came from" between cards. The source card travels in ?from= as its path only
// (ids, never names), and the target looks up the label itself.

const ID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const CLIENT = new RegExp(`^/admin/clients/(${ID})$`, 'i')
const TREATMENT = new RegExp(`^/admin/clients/(${ID})/treatments/(${ID})$`, 'i')
const VOUCHER = new RegExp(`^/admin/vouchers/(${ID})$`, 'i')

export type Source =
  | { type: 'client'; id: string; path: string }
  | { type: 'treatment'; id: string; clientId: string; path: string }
  | { type: 'voucher'; id: string; path: string }

/** Only the three card paths are accepted, so a crafted link cannot send anyone elsewhere. */
export function parseFrom(value: string | undefined): Source | null {
  const path = value ?? ''
  const client = CLIENT.exec(path)
  if (client) return { type: 'client', id: client[1], path }
  const treatment = TREATMENT.exec(path)
  if (treatment) return { type: 'treatment', clientId: treatment[1], id: treatment[2], path }
  const voucher = VOUCHER.exec(path)
  return voucher ? { type: 'voucher', id: voucher[1], path } : null
}

export const withFrom = (href: string, source: string | null) =>
  source && href !== source ? `${href}?from=${encodeURIComponent(source)}` : href

/** The ❓ button of a card: opens or closes the question section on the same card. */
export function cardChatHref(card: string, from: string | undefined, open: boolean): string {
  const query = [from && parseFrom(from) ? `from=${encodeURIComponent(from)}` : '', open ? '' : 'chat=1'].filter(Boolean).join('&')
  return `${card}${query ? `?${query}` : ''}${open ? '' : '#chat'}`
}
