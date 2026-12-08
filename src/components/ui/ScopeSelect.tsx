'use client'

import type { Scope } from '@/lib/filters/scope'

/** Dropdown for a three-way list filter; the first choice is the default. */
export default function ScopeSelect({ label, labels, value, onChange }: {
  /** For screen readers; the choices name themselves on screen */
  label: string
  labels: Record<Scope, string>
  value: Scope
  onChange: (value: Scope) => void
}) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as Scope)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
      {(Object.keys(labels) as Scope[]).map((k) => (
        <option key={k} value={k}>{labels[k]}</option>
      ))}
    </select>
  )
}
