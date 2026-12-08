'use client'

import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import {
  emptyVoucherFilter, filterVouchers, PAGE_SIZE, type VoucherFilter, type VoucherListRow,
} from '@/lib/vouchers/list'
import { effectiveStatus, statusColors, statusLabels } from '@/lib/vouchers/status'

const selectClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm'
const badge = 'rounded-full px-2 py-0.5 text-xs'

const day = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso)) : '—'

/** Live search and filters over every voucher, all applied in the browser on each change. */
export default function VoucherList({ rows }: { rows: VoucherListRow[] }) {
  const [filter, setFilter] = useState<VoucherFilter>(emptyVoucherFilter)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const set = (patch: Partial<VoucherFilter>) => {
    setFilter((f) => ({ ...f, ...patch }))
    setLimit(PAGE_SIZE)
  }
  const now = new Date()
  const found = filterVouchers(rows, filter, now)
  const shown = found.slice(0, limit)

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={filter.q}
        onChange={(e) => set({ q: e.target.value })}
        placeholder="חיפוש לפי מספר, שם, סוג או הערות"
        aria-label="חיפוש שוברים"
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
        <select aria-label="סטטוס" value={filter.status} onChange={(e) => set({ status: e.target.value as VoucherFilter['status'] })} className={selectClass}>
          <option value="">כל הסטטוסים</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={filter.includeOldVersions} onChange={(e) => set({ includeOldVersions: e.target.checked })} />
          כולל גרסאות קודמות
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={filter.includeExpired} onChange={(e) => set({ includeExpired: e.target.checked })} />
          כלול פגי-תוקף
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={filter.includeArchived} onChange={(e) => set({ includeArchived: e.target.checked })} />
          כולל ארכיון
        </label>
      </div>
      <p className="text-sm text-gray-500">{found.length} שוברים</p>

      {found.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-6 text-center text-gray-500">
          {rows.length === 0 ? 'עדיין אין שוברים. אפשר להוסיף שובר חדש.' : 'לא נמצאו שוברים מתאימים.'}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {shown.map((v) => {
            const status = effectiveStatus(v.status, v.expiry_date, now)
            // An older revision sits right under its latest version: indented and greyed out
            const older = v.version < v.version_count
            return (
              <li key={`${v.id}-${v.version}`} className={older ? 'bg-gray-50/60' : undefined}>
                <Link href={`/admin/vouchers/${v.id}?v=${v.version}`} className={`block py-3 pe-4 hover:bg-gray-50 ${older ? 'ps-10 text-gray-400' : 'ps-4'}`}>
                  <div className={`flex flex-wrap items-center justify-between gap-2 text-sm ${older ? 'text-gray-400' : 'text-gray-900'}`}>
                    <span className="font-medium">
                      <span dir="ltr">{v.voucher_number}</span>
                      <span className={`${badge} ms-2 ${statusColors[status]}`}>{statusLabels[status]}</span>
                      {v.version_count > 1 && <span className={`${badge} ms-2 bg-blue-50 text-blue-700`}>גרסה {v.version}</span>}
                      {v.deleted_at && <span className={`${badge} ms-2 bg-red-100 text-red-700`}>בארכיון</span>}
                    </span>
                    <span>{v.amount !== null ? `₪${v.amount}` : '—'}</span>
                  </div>
                  <p className={`text-xs ${older ? 'text-gray-400' : 'text-gray-500'}`}>
                    {v.receiver_name ?? '—'}{v.payer_name ? ` · משלם/ת: ${v.payer_name}` : ''} · תוקף: {day(v.expiry_date)}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      {found.length > shown.length && (
        <button type="button" onClick={() => setLimit((l) => l + PAGE_SIZE)} className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700">
          הצגת עוד
        </button>
      )}
    </div>
  )
}
