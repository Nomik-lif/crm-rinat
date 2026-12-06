'use client'

import { useState } from 'react'

const inputClass = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

/**
 * Free-text voucher type with a list of the known treatment types. The list always shows every type
 * (a native datalist hides all but the matching ones once a value is selected), and choosing one
 * calls onPick so the form can fill the default price.
 */
export default function TypeField({
  value, names, onChange, onPick,
}: {
  value: string
  names: string[]
  onChange: (value: string) => void
  onPick: (name: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative">
      <div className="flex gap-1">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          className={inputClass}
          autoComplete="off"
        />
        <button
          type="button"
          aria-label="הצגת סוגי הטיפול"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((o) => !o)}
          className="rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-600"
        >
          ▾
        </button>
      </div>
      {open && names.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-gray-200 bg-white text-sm shadow-lg">
          {names.map((n) => (
            <li key={n}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onPick(n)
                  setOpen(false)
                }}
                className="block w-full px-3 py-2 text-start hover:bg-gray-50"
              >
                {n}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
