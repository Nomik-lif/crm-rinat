import Link from '@/components/ui/AppLink'
import { withFrom } from '@/lib/nav/from'
import type { VoucherListRow } from '@/lib/vouchers/list'
import { redeemedText } from '@/lib/vouchers/redemption'
import { effectiveStatus, showsExpiry, statusColors, statusLabels } from '@/lib/vouchers/status'
import { dateFormatter } from '@/lib/dates/formatter'

const day = (iso: string | null) =>
  iso ? dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(`${iso}T12:00:00Z`)) : '—'

/** Vouchers a client is connected to (receiver, payer or redeemer), shown on the client card. */
export default function ClientVouchers({ rows, source }: { rows: (VoucherListRow & { forName: string | null })[]; source: string }) {
  const now = new Date()
  return (
    <section className="space-y-3 rounded-xl border border-gray-100 bg-white p-5">
      <h2 className="text-lg font-bold text-gray-900">שוברים</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">אין שוברים</p>
      ) : (
        <ul className="divide-y divide-gray-100 text-sm">
          {rows.map((v) => {
            const status = effectiveStatus(v.status, v.expiry_date, now)
            return (
              <li key={v.id}>
                <Link href={withFrom(`/admin/vouchers/${v.id}`, source)} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 hover:bg-gray-50">
                  <span dir="ltr" className="font-medium text-gray-900">{v.voucher_number}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${statusColors[status]}`}>{statusLabels[status]}</span>
                  {v.forName && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-800">עבור {v.forName}</span>}
                  {status === 'used' && <span className="text-xs text-gray-600">{redeemedText(v.used_at)}</span>}
                  {showsExpiry(status) && <span className="text-xs text-gray-600">תוקף: {day(v.expiry_date)}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
