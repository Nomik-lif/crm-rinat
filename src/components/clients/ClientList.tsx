'use client'

import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import { inactiveLabel } from '@/lib/clients/labels'
import { filterClients, type ClientSummary } from '@/lib/clients/search'
import { clientSortLabels, sortClients, type ClientSort } from '@/lib/clients/sort'

const badge = 'rounded-full px-2 py-0.5 text-xs'

const visitDate = (iso: string) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))

export default function ClientList({ clients, lastVisits }: { clients: ClientSummary[]; lastVisits: Record<string, string> }) {
  const [sort, setSort] = useState<ClientSort>('first')
  const [q, setQ] = useState('')
  const [includeInactive, setIncludeInactive] = useState(false)
  const [includeArchived, setIncludeArchived] = useState(false)
  const shown = sortClients(filterClients(clients, { q, includeInactive, includeArchived }), sort, lastVisits)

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
      <div className="flex flex-wrap gap-5 text-sm text-gray-600">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
          כולל לא פעילים
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
          כולל ארכיון
        </label>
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
              <Link href={`/admin/clients/${c.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-gray-50">
                <span className="text-xs text-gray-400">#{c.client_number}</span>
                <span className="font-medium text-gray-900">{c.first_name} {c.last_name}</span>
                {c.alternative_names.length > 0 && <span className="text-xs text-gray-400">({c.alternative_names.join(', ')})</span>}
                {c.phone ? (
                  <span dir="ltr" className="text-sm text-gray-500">{c.phone}</span>
                ) : c.import_source ? null : (
                  <span className={`${badge} bg-amber-100 text-amber-800`}>חסר טלפון</span>
                )}
                {sort === 'recent' && lastVisits[c.id] && <span className="text-xs text-gray-400">טיפול אחרון: {visitDate(lastVisits[c.id])}</span>}
                {!c.is_active && <span className={`${badge} bg-gray-200 text-gray-700`}>{inactiveLabel(c.gender)}</span>}
                {c.deleted_at && <span className={`${badge} bg-red-100 text-red-700`}>בארכיון</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
