'use client'

import { useEffect, useState } from 'react'

/** Corner arrows pointing outwards (expand) or inwards (restore); drawn as SVG so it looks the same everywhere. */
function ExpandIcon({ restore = false }: { restore?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {restore ? (
        <path d="M10 4v6H4M14 20v-6h6M10 10L3 3M14 14l7 7" />
      ) : (
        <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
      )}
    </svg>
  )
}

/** Dialog frame shared by the read-only and editable versions: a popup that can be maximized and restored. */
const dialogButton = 'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100'

function Frame({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const [full, setFull] = useState(false)

  // Esc closes the dialog
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 ${full ? 'p-0' : 'p-4'}`} onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`flex flex-col bg-white shadow-xl ${full ? 'h-full w-full' : 'max-h-[85vh] w-full max-w-2xl rounded-xl'}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setFull(!full)}
              aria-label={full ? 'החזרה לגודל רגיל' : 'הגדלה למסך מלא'}
              title={full ? 'החזרה לגודל רגיל' : 'הגדלה למסך מלא'}
              className={dialogButton}
            >
              <ExpandIcon restore={full} />
            </button>
            <button type="button" onClick={onClose} aria-label="סגירה" title="סגירה" className={dialogButton}>
              ✕
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4">{children}</div>
      </div>
    </div>
  )
}

// A bordered blue square so the expand button stands out next to a field label
const expandButton = 'inline-flex h-7 w-7 items-center justify-center rounded-md border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100'

/**
 * A card field with long text: the label row carries an expand button (when there is text),
 * and the value shows a short preview. The button opens the full text in a roomy dialog.
 */
export function ExpandableField({ label, text, className }: { label: string; text: string | null; className?: string }) {
  const [open, setOpen] = useState(false)
  const hasText = !!text && text.trim() !== ''
  return (
    <div className={className}>
      <dt className="flex items-center gap-2 text-xs text-gray-500">
        {label}
        {hasText && (
          <button type="button" onClick={() => setOpen(true)} aria-label="הרחבה" title="הרחבה" className={expandButton}>
            <ExpandIcon />
          </button>
        )}
      </dt>
      <dd className="max-h-40 overflow-hidden whitespace-pre-wrap text-sm text-gray-900">{hasText ? text : '—'}</dd>
      {open && (
        <Frame title={label.replace(/:$/, '')} onClose={() => setOpen(false)}>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-gray-900">{text}</p>
        </Frame>
      )}
    </div>
  )
}

/** Editable long text: the usual box plus an expand button that opens the same text in a roomy, maximizable dialog. */
export function ExpandableTextarea({
  title, value, onChange, rows, className,
}: {
  title: string
  value: string
  onChange: (value: string) => void
  rows: number
  className: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className={className} />
      <button type="button" onClick={() => setOpen(true)} aria-label="הרחבה" title="הרחבה" className={`absolute bottom-2 left-2 ${expandButton}`}>
        <ExpandIcon />
      </button>
      {open && (
        <Frame title={title} onClose={() => setOpen(false)}>
          <textarea
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="h-full min-h-[50vh] w-full resize-none rounded-lg border border-gray-300 p-3 text-sm leading-relaxed"
          />
        </Frame>
      )}
    </div>
  )
}
