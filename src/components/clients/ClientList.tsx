'use client'

import PhotoCircle from '@/components/clients/photo/PhotoCircle'
import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import ScopeSelect from '@/components/ui/ScopeSelect'
import { filterClients, type ClientSummary } from '@/lib/clients/search'
import { archiveLabels, type Scope } from '@/lib/filters/scope'
import { clientSortLabels, sortClients, type ClientSort } from '@/lib/clients/sort'
import { dateFormatter } from '@/lib/dates/formatter'
import { thumbPath } from '@/lib/photos/paths'
import { usePhotoUrls } from '@/lib/photos/usePhotoUrls'

const badge = 'rounded-full px-2 py-0.5 text-xs'

const visitDate = (iso: string) => dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))

export default function ClientList({ clients, lastVisits }: { clients: ClientSummary[]; lastVisits: Record<string, string> }) {
  const [sort, setSort] = useState<ClientSort>('first')
  const [q, setQ] = useState('')
  const [archived, setArchived] = useState<Scope>('without')
  const shown = sortClients(filterClients(clients, { q, archived }), sort, lastVisits)
  // Every picture at once, so searching and sorting ask for nothing new
  const photos = usePhotoUrls(clients.flatMap((c) => (c.photo_token ? [thumbPath(c.id, c.photo_token)] : [])))

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="חיפוש לפי שם, טלפון או מספר לקוחה"
        aria-label="חיפוש לקוחות"
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <div className="flex flex-wrap items-center gap-5 text-sm text-gray-600">
        <ScopeSelect label="ארכיון" labels={archiveLabels} value={archived} onChange={setArchived} />
        <label className="flex items-center gap-2">
          מיון:
          <select value={sort} onChange={(e) => setSort(e.target.value as ClientSort)} className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm">
            {(Object.keys(clientSortLabels) as ClientSort[]).map((k) => (
              <option key={k} value={k}>{clientSortLabels[k]}</option>
            ))}
          </select>
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-6 text-center text-gray-500">
          {clients.length === 0 ? 'עדיין אין לקוחות. אפשר להוסיף לקוחה חדשה.' : 'לא נמצאו לקוחות מתאימות.'}
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                <PhotoCircle url={c.photo_token ? photos[thumbPath(c.id, c.photo_token)] : undefined} className="h-10 w-10" />
                {/* The details wrap beside the picture, not under it */}
                <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-xs text-gray-400">#{c.client_number}</span>
                  <span className="font-medium text-gray-900">{c.first_name} {c.last_name}</span>
                  {c.alternative_names.length > 0 && <span className="text-xs text-gray-400">({c.alternative_names.join(', ')})</span>}
                  {c.phone || c.phone2 ? (
                    <span dir="ltr" className="text-sm text-gray-500">{c.phone || c.phone2}</span>
                  ) : c.import_source ? null : (
                    <span className={`${badge} bg-amber-100 text-amber-800`}>חסר טלפון</span>
                  )}
                  {sort === 'recent' && lastVisits[c.id] && <span className="text-xs text-gray-400">טיפול אחרון: {visitDate(lastVisits[c.id])}</span>}
                  {c.deleted_at && <span className={`${badge} bg-red-100 text-red-700`}>בארכיון</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
