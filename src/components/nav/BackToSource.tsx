import Link from '@/components/ui/AppLink'
import { getClient } from '@/lib/clients/queries'
import { parseFrom, type Source } from '@/lib/nav/from'
import { getVoucher } from '@/lib/vouchers/queries'

/** The Hebrew label of the card we came from; null when it can no longer be read. */
async function label(source: Source): Promise<string | null> {
  if (source.type === 'voucher') {
    const found = await getVoucher(source.id)
    return found ? `חזרה לשובר ${found.voucher.voucher_number}` : null
  }
  const client = await getClient(source.type === 'client' ? source.id : source.clientId)
  if (!client) return null
  const name = `${client.first_name} ${client.last_name}`
  return source.type === 'client' ? `חזרה לכרטיס של ${name}` : `חזרה לטיפול של ${name}`
}

/**
 * A second "back" link next to the list link, shown when a card was reached from another card.
 * `skip` holds paths the page already links back to, so the same link never appears twice.
 */
export default async function BackToSource({ from, skip = [] }: { from?: string; skip?: string[] }) {
  const source = parseFrom(from)
  if (!source || skip.includes(source.path)) return null
  const text = await label(source)
  return text ? <Link href={source.path} className="text-sm text-blue-600">→ {text}</Link> : null
}
