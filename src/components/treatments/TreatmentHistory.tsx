'use client'

import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import ScopeSelect from '@/components/ui/ScopeSelect'
import { archiveLabels, inScope, type Scope } from '@/lib/filters/scope'
import { withFrom } from '@/lib/nav/from'
import type { TreatmentWithType } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'
import { dateFormatter } from '@/lib/dates/formatter'

const when = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

/** A client's treatments; rows are links unless the client is archived (read-only). */
export default function TreatmentHistory({ treatments, readOnly, source }: { treatments: TreatmentWithType[]; readOnly: boolean; source: string }) {
  const [archived, setArchived] = useState<Scope>('without')
  const visible = treatments.filter((t) => inScope(t.deleted_at !== null, archived))

  return (
    <div className="space-y-3">
      <ScopeSelect label="ארכיון" labels={archiveLabels} value={archived} onChange={setArchived} />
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
