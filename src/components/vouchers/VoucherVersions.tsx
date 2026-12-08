import Link from '@/components/ui/AppLink'
import type { VoucherVersionRow } from '@/lib/vouchers/queries'
import { dateFormatter } from '@/lib/dates/formatter'

const when = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

/** The version history of a voucher; choosing one shows it (read-only) on the card. */
export default function VoucherVersions({ voucherId, versions, selected }: { voucherId: string; versions: VoucherVersionRow[]; selected: number }) {
  if (versions.length < 2) return null
  return (
    <section aria-label="גרסאות" className="space-y-2">
      <h2 className="text-sm font-medium text-gray-700">גרסאות</h2>
      <ul className="flex flex-wrap gap-2 text-sm">
        {versions.map((v, i) => (
          <li key={v.id}>
            <Link
              href={`/admin/vouchers/${voucherId}?v=${v.version}`}
              className={`block rounded-lg border px-3 py-1.5 ${v.version === selected ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-gray-200 text-gray-600'}`}
            >
              גרסה {v.version}{i === 0 ? ' (אחרונה)' : ''} · {when(v.created_at)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
