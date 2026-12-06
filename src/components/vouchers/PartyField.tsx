'use client'

import { useState } from 'react'
import { filterClients, type ClientSummary } from '@/lib/clients/search'

const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

type Props = {
  label: string
  name: string
  clientId: string
  clients: ClientSummary[]
  warning?: string | null
  onChange: (name: string, clientId: string) => void
}

/**
 * A free-text name (anyone can receive or pay for a voucher) with an optional link to an existing client.
 * Typing a name suggests matching clients; choosing one links it, and "remove link" keeps the name.
 */
export default function PartyField({ label, name, clientId, clients, warning, onChange }: Props) {
  const [searching, setSearching] = useState(false)
  const linked = clients.find((c) => c.id === clientId)
  const suggestions = searching && !linked && name.trim().length >= 2
    ? filterClients(clients, { q: name, includeInactive: true, includeArchived: false }).slice(0, 5)
    : []

  return (
    <div className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      <input
        value={name}
        aria-label={label}
        onChange={(e) => {
          setSearching(true)
          // Editing the name after linking breaks the link, so it never points at a different person
          onChange(e.target.value, '')
        }}
        className={inputClass}
      />
      {linked && (
        <p className="mt-1 flex items-center gap-2 text-xs text-green-800">
          מקושר/ת ללקוחה: {linked.first_name} {linked.last_name}
          <button type="button" onClick={() => onChange(name, '')} className="text-blue-600 underline">הסרת קישור</button>
        </p>
      )}
      {suggestions.length > 0 && (
        <ul className="mt-1 divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white text-sm">
          {suggestions.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => { setSearching(false); onChange(`${c.first_name} ${c.last_name}`, c.id) }}
                className="w-full px-3 py-2 text-start hover:bg-gray-50"
              >
                קישור ללקוחה: {c.first_name} {c.last_name} {c.phone ? `(${c.phone})` : ''}
              </button>
            </li>
          ))}
        </ul>
      )}
      {warning && <span className="mt-1 block rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900">{warning}</span>}
    </div>
  )
}
