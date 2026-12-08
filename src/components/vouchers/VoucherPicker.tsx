'use client'

import { useState } from 'react'
import { emptyVoucherFilter, filterVouchers, type VoucherListRow } from '@/lib/vouchers/list'
import { effectiveStatus, statusColors, statusLabels } from '@/lib/vouchers/status'
import { dateFormatter } from '@/lib/dates/formatter'

const day = (iso: string | null) =>
  iso ? dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(`${iso}T12:00:00Z`)) : '—'

type Props = {
  /** One row per voucher version; the picker shows each voucher once (its latest version). */
  vouchers: VoucherListRow[]
  value: string
  onChange: (voucherId: string) => void
}

/**
 * Search for the voucher that pays for a treatment, by number, receiver or payer.
 * Only new vouchers can be chosen: the others are listed greyed out with their status so it is clear why.
 * An outdated one can be chosen, with a warning.
 */
export default function VoucherPicker({ vouchers, value, onChange }: Props) {
  const [q, setQ] = useState('')
  const now = new Date()
  const chosen = vouchers.find((v) => v.id === value)
  const found = q.trim() ? filterVouchers(vouchers, { ...emptyVoucherFilter, q }, now).slice(0, 8) : []

  if (chosen) {
    const status = effectiveStatus(chosen.status, chosen.expiry_date, now)
    return (
      <div className="space-y-1 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-gray-900">
        <p className="flex flex-wrap items-center gap-2">
          <span dir="ltr" className="font-medium">{chosen.voucher_number}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs ${statusColors[status]}`}>{statusLabels[status]}</span>
          <button type="button" onClick={() => onChange('')} className="text-blue-600 underline">החלפה</button>
        </p>
        <p className="text-xs text-gray-600">
          {chosen.receiver_name ?? '—'} · {chosen.voucher_type ?? '—'} · {chosen.amount !== null ? `₪${chosen.amount}` : '—'} · תוקף: {day(chosen.expiry_date)}
        </p>
        {status === 'outdated' && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900">פג תוקף של השובר. אפשר להמשיך אם זה בסדר.</p>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="חיפוש שובר לפי מספר או שם"
        aria-label="חיפוש שובר"
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      {q.trim() && found.length === 0 && <p className="text-xs text-gray-500">לא נמצאו שוברים</p>}
      {found.length > 0 && (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white text-sm">
          {found.map((v) => {
            const status = effectiveStatus(v.status, v.expiry_date, now)
            const usable = v.status === 'new'
            return (
              <li key={v.id}>
                <button
                  type="button"
                  disabled={!usable}
                  onClick={() => onChange(v.id)}
                  className={`flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-start ${usable ? 'hover:bg-gray-50' : 'cursor-not-allowed opacity-50'}`}
                >
                  <span dir="ltr" className="font-medium">{v.voucher_number}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${statusColors[status]}`}>{statusLabels[status]}</span>
                  <span className="text-xs text-gray-600">{v.receiver_name ?? '—'} · תוקף: {day(v.expiry_date)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
