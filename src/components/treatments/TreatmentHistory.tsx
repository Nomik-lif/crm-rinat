'use client'

import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import { withFrom } from '@/lib/nav/from'
import type { TreatmentWithType } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'

const when = (iso: string) =>
  new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

/** A client's treatments; rows are links unless the client is archived (read-only). */
export default function TreatmentHistory({ treatments, readOnly, source }: { treatments: TreatmentWithType[]; readOnly: boolean; source: string }) {
  const [showArchived, setShowArchived] = useState(false)
  const visible = treatments.filter((t) => showArchived || !t.deleted_at)

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
        כולל ארכיון
      </label>
      {visible.length === 0 ? (
        <p className="text-sm text-gray-500">אין טיפולים להצגה.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {visible.map((t) => {
            const row = (
              <div className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-900">
                  <span className="font-medium">{t.treatment_types?.name ?? '—'}</span>
                  <span>{t.price !== null ? `₪${t.price}` : '—'} · {paymentLabel(t.payment_method)}</span>
                </div>
                <p className="truncate text-xs text-gray-500">
                  {when(t.treatment_date)}
                  {t.deleted_at && <span className="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-red-700">בארכיון</span>}
                  {t.notes && ` · ${t.notes.split('\n')[0]}`}
                </p>
              </div>
            )
            return (
              <li key={t.id}>
                {readOnly ? row : (
                  <Link href={withFrom(`/admin/clients/${t.client_id}/treatments/${t.id}`, source)} className="block hover:bg-gray-50">
                    {row}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
