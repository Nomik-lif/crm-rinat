'use client'

import Link from '@/components/ui/AppLink'
import { useState } from 'react'
import { filterClients, type ClientSummary } from '@/lib/clients/search'

/** Search among active clients to choose who a new treatment is for. */
export default function ClientPicker({ clients }: { clients: ClientSummary[] }) {
  const [q, setQ] = useState('')
  const shown = filterClients(clients, { q, includeInactive: false, includeArchived: false })

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="חיפוש לפי שם, טלפון או מספר לקוחה"
        aria-label="חיפוש לקוחות"
        autoFocus
        className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      {shown.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-6 text-center text-gray-500">לא נמצאו לקוחות פעילות</p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {shown.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clients/${c.id}/treatments/new`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-gray-50">
                <span className="text-xs text-gray-400">#{c.client_number}</span>
                <span className="font-medium text-gray-900">{c.first_name} {c.last_name}</span>
                {c.alternative_names.length > 0 && <span className="text-xs text-gray-400">({c.alternative_names.join(', ')})</span>}
                {c.phone && <span dir="ltr" className="text-sm text-gray-500">{c.phone}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
