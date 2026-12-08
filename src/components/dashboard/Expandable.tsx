'use client'

import { useState } from 'react'

/** Folded part of a gadget list. The button stays below it, so closing is where the reader ends up. */
export default function Expandable({ count, children }: { count: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {open && children}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="mt-2 flex items-center gap-1 text-xs text-blue-600">
        {/* First in a right-to-left row, so the arrow sits to the right of the word */}
        <span aria-hidden="true">{open ? '▲' : '▼'}</span>
        <span>{open ? 'צמצם' : `הרחב (${count})`}</span>
      </button>
    </>
  )
}
