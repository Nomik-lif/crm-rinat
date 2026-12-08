import Link from '@/components/ui/AppLink'
import { withFrom } from '@/lib/nav/from'
import type { VoucherListRow } from '@/lib/vouchers/list'
import { effectiveStatus, showsExpiry, statusColors, statusLabels } from '@/lib/vouchers/status'
import { dateFormatter } from '@/lib/dates/formatter'

const day = (iso: string | null) =>
  iso ? dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(`${iso}T12:00:00Z`)) : '—'

/** Other vouchers of this voucher's payer or receiver; each line names the other side. */
export default function OtherVouchers({ title, rows, show, source }: {
  title: string
  rows: VoucherListRow[]
  /** Which name each line shows */
  show: 'receiver' | 'payer'
  source: string
}) {
  const now = new Date()
  return (
    <section className="space-y-3 rounded-xl border border-gray-100 bg-white p-5">
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">אין שוברים נוספים</p>
      ) : (
        <ul className="divide-y divide-gray-100 text-sm">
          {rows.map((v) => {
            const status = effectiveStatus(v.status, v.expiry_date, now)
            return (
              <li key={v.id}>
                <Link href={withFrom(`/admin/vouchers/${v.id}`, source)} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 hover:bg-gray-50">
                  <span dir="ltr" className="font-medium text-gray-900">{v.voucher_number}</span>
                  <span className="text-gray-700">
                    {show === 'receiver' ? `למי: ${v.receiver_name ?? '—'}` : `ממי: ${v.payer_name ?? '—'}`}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${statusColors[status]}`}>{statusLabels[status]}</span>
                  {showsExpiry(status) && <span className="text-xs text-gray-600">תוקף: {day(v.expiry_date)}</span>}
                  {v.deleted_at && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">בארכיון</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
