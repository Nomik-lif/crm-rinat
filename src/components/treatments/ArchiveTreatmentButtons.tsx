'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { archiveTreatment, restoreTreatment } from '@/lib/actions/treatments'

/** Archive (or restore, for an archived treatment), always behind a confirmation window. */
export default function ArchiveTreatmentButtons({ clientId, id, archived }: { clientId: string; id: string; archived: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const verb = archived ? 'שחזור' : 'העברה לארכיון'

  function confirm() {
    setMessage(null)
    startTransition(async () => {
      try {
        const result = archived ? await restoreTreatment(clientId, id) : await archiveTreatment(clientId, id, reason)
        if (!result.ok) {
          setMessage(result.message)
          return
        }
        setOpen(false)
        router.push(`/admin/clients/${clientId}?toast=${archived ? 'treatment_restored' : 'treatment_archived'}`)
        router.refresh()
      } catch (error) {
        console.error(error)
        setMessage('אין תקשורת עם השרת. נסי שוב.')
      }
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setReason('')
          setMessage(null)
          setOpen(true)
        }}
        className={`rounded-lg border px-4 py-2 text-sm ${archived ? 'border-blue-600 text-blue-700' : 'border-red-200 text-red-600'}`}
      >
        {verb}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={verb} className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold text-gray-900">{verb}</h2>
            <p className="text-sm text-gray-600">
              {archived ? 'להחזיר את הטיפול מהארכיון?' : 'הטיפול יוסתר מההיסטוריה. הפרטים נשמרים ואפשר לשחזר אותו בכל עת.'}
            </p>
            {!archived && (
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="סיבה (לא חובה)"
                rows={2}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            )}
            {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={confirm} disabled={pending} className={`rounded-lg px-4 py-2 text-sm text-white disabled:opacity-50 ${archived ? 'bg-blue-600' : 'bg-red-600'}`}>
                {pending ? 'רגע...' : 'אישור'}
              </button>
              <button type="button" onClick={() => setOpen(false)} disabled={pending} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
