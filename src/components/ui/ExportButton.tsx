'use client'

import { useState } from 'react'
import { buildXlsx, type XlsxCell, type XlsxColumn } from '@/lib/export/xlsx'
import { dateFormatter } from '@/lib/dates/formatter'

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Excel icon button: asks the server for the rows and builds the .xlsx file in the browser. */
export default function ExportButton({ load, columns, sheetName, filePrefix }: {
  load: () => Promise<{ ok: true; rows: XlsxCell[][] } | { ok: false }>
  columns: XlsxColumn[]
  sheetName: string
  filePrefix: string
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function download() {
    setBusy(true)
    setFailed(false)
    try {
      const result = await load()
      if (!result.ok) return setFailed(true)
      const file = buildXlsx({ sheetName, columns, rows: result.rows })
      // Copied into a plain ArrayBuffer, which is what Blob accepts
      const bytes = new ArrayBuffer(file.byteLength)
      new Uint8Array(bytes).set(file)
      const url = URL.createObjectURL(new Blob([bytes], { type: XLSX_TYPE }))
      const link = document.createElement('a')
      link.href = url
      link.download = `${filePrefix}-${dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date())}.xlsx`
      link.click()
      // Revoking at once can cancel the download in some browsers
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (error) {
      console.error(error)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="flex items-center gap-2">
      {failed && <span role="alert" className="text-xs text-red-600">הייצוא לא הצליח. נסי שוב.</span>}
      <button
        type="button"
        onClick={download}
        disabled={busy}
        title="ייצוא לאקסל"
        aria-label="ייצוא לאקסל"
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-green-300 bg-green-50 text-green-700 hover:bg-green-100 disabled:opacity-50"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path d="M6 2h9l5 5v15H6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M15 2v5h5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9.5 11.5l6 7M15.5 11.5l-6 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </button>
    </span>
  )
}
