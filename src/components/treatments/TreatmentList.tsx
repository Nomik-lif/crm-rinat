'use client'

import { PhotoButton } from '@/components/clients/photo/ClientPhoto'
import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import ScopeSelect from '@/components/ui/ScopeSelect'
import { archiveLabels } from '@/lib/filters/scope'
import {
  emptyTreatmentFilter, filterTreatments, PAGE_SIZE, type DateRange, type TreatmentFilter, type TreatmentListRow,
} from '@/lib/treatments/list'
import { paymentLabel, paymentLabels, type TypeOption } from '@/lib/treatments/rules'
import { dateFormatter } from '@/lib/dates/formatter'
import { thumbPath } from '@/lib/photos/paths'
import { usePhotoUrls } from '@/lib/photos/usePhotoUrls'

const when = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

const selectClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm'
const badge = 'rounded-full px-2 py-0.5 text-xs'
const ranges: [DateRange, string][] = [
  ['all', '📅 הכל'], ['7d', '7 ימים אחרונים'], ['30d', '30 ימים אחרונים'], ['31-90d', '31–90 ימים אחורה'],
]

/** Live search and filters over every treatment, all applied in the browser on each change. */
export default function TreatmentList({ rows, types }: { rows: TreatmentListRow[]; types: TypeOption[] }) {
  const [filter, setFilter] = useState<TreatmentFilter>(emptyTreatmentFilter)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const set = (patch: Partial<TreatmentFilter>) => {
    setFilter((f) => ({ ...f, ...patch }))
    setLimit(PAGE_SIZE)
  }
  const found = filterTreatments(rows, filter, new Date())
  const shown = found.slice(0, limit)
  // One request for every pictured client, so searching does not ask again
  const thumbOf = (t: TreatmentListRow) => (t.client_photo_token ? thumbPath(t.client_id, t.client_photo_token) : null)
  const photos = usePhotoUrls(Array.from(new Set(rows.flatMap((t) => thumbOf(t) ?? []))))

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={filter.q}
        onChange={(e) => set({ q: e.target.value })}
        placeholder="חיפוש לפי שם, טלפון, סוג טיפול או הערות"
        aria-label="חיפוש טיפולים"
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
        <select aria-label="סוג טיפול" value={filter.typeId} onChange={(e) => set({ typeId: e.target.value })} className={selectClass}>
          <option value="">כל הסוגים</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
        <select aria-label="אמצעי תשלום" value={filter.payment} onChange={(e) => set({ payment: e.target.value })} className={selectClass}>
          <option value="">כל אמצעי התשלום</option>
          {Object.entries(paymentLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select aria-label="תאריך" value={filter.range} onChange={(e) => set({ range: e.target.value as DateRange })} className={selectClass}>
          {ranges.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <ScopeSelect label="ארכיון" labels={archiveLabels} value={filter.archived} onChange={(archived) => set({ archived })} />
      </div>
      <p className="text-sm text-gray-500">{found.length} טיפולים</p>

      {found.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-6 text-center text-gray-500">
          {rows.length === 0 ? 'עדיין אין טיפולים. אפשר להוסיף טיפול חדש.' : 'לא נמצאו טיפולים מתאימים.'}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {shown.map((t) => (
            <li key={t.id} className="flex items-center gap-3 ps-4 hover:bg-gray-50">
              {/* Outside the link: tapping the picture enlarges it, tapping the rest opens the treatment */}
              <PhotoButton
                clientId={t.client_id}
                token={t.client_photo_token}
                name={`${t.client_first_name} ${t.client_last_name}`}
                thumbUrl={photos[thumbOf(t) ?? '']}
              />
              <Link href={`/admin/clients/${t.client_id}/treatments/${t.id}`} className="block min-w-0 flex-1 py-3 pe-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-900">
                  <span className="font-medium">
                    {t.client_first_name} {t.client_last_name}
                    {t.client_deleted_at && <span className={`${badge} ms-2 bg-red-100 text-red-700`}>הלקוחה בארכיון</span>}
                    {t.deleted_at && <span className={`${badge} ms-2 bg-red-100 text-red-700`}>בארכיון</span>}
                  </span>
                  <span>{t.price !== null ? `₪${t.price}` : '—'} · {paymentLabel(t.payment_method)}</span>
                </div>
                <p className="text-xs text-gray-500">{when(t.treatment_date)} · {t.type_name ?? '—'}</p>
              </Link>
            </li>
          ))}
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
