'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { archiveVoucher, markDuplicate, restoreVoucher, setVoucherStatus, type VoucherActionResult } from '@/lib/actions/vouchers'
import type { VoucherStatus } from '@/lib/vouchers/status'

type Kind = 'cancel' | 'duplicate' | 'reopen' | 'archive' | 'restore'

const copy: Record<Kind, { title: string; body: string; button: string; toast: string; danger: boolean }> = {
  cancel: { title: 'ביטול שובר', body: 'השובר יסומן כמבוטל ולא יהיה אפשר לממש אותו. אפשר להחזיר אותו לחדש בהמשך.', button: 'ביטול שובר', toast: 'voucher_updated', danger: true },
  duplicate: { title: 'סימון ככפול', body: 'השובר הזה הוא עותק של שובר אחר. כתבי את המספר של השובר שנשאר.', button: 'סימון ככפול', toast: 'voucher_updated', danger: true },
  reopen: { title: 'החזרה לחדש', body: 'השובר יחזור להיות חדש וזמין למימוש. אם הוא נוצל בטיפול, הקשר בין השובר לטיפול יימחק (הטיפול עצמו לא משתנה).', button: 'החזרה לחדש', toast: 'voucher_updated', danger: false },
  archive: { title: 'העברה לארכיון', body: 'השובר וכל הגרסאות שלו יוסתרו מהרשימה. הכול נשמר ואפשר לשחזר בכל עת.', button: 'העברה לארכיון', toast: 'voucher_archived', danger: true },
  restore: { title: 'שחזור', body: 'להחזיר את השובר מהארכיון?', button: 'שחזור', toast: 'voucher_restored', danger: false },
}

/** Which buttons make sense for a voucher in this state. Every one opens a confirmation window first. */
function kindsFor(status: VoucherStatus, archived: boolean): Kind[] {
  if (archived) return ['restore']
  const kinds: Kind[] = []
  if (status === 'new') kinds.push('cancel', 'duplicate')
  if (status === 'cancelled') kinds.push('duplicate')
  if (status !== 'new') kinds.push('reopen')
  kinds.push('archive')
  return kinds
}

export default function VoucherStatusButtons({ id, status, archived }: { id: string; status: VoucherStatus; archived: boolean }) {
  const router = useRouter()
  const [kind, setKind] = useState<Kind | null>(null)
  const [reason, setReason] = useState('')
  const [keptNumber, setKeptNumber] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function confirm(k: Kind) {
    setMessage(null)
    startTransition(async () => {
      try {
        let result: VoucherActionResult
        if (k === 'cancel') result = await setVoucherStatus(id, 'cancelled')
        else if (k === 'reopen') result = await setVoucherStatus(id, 'new')
        else if (k === 'duplicate') result = await markDuplicate(id, keptNumber)
        else if (k === 'archive') result = await archiveVoucher(id, reason)
        else result = await restoreVoucher(id)
        if (!result.ok) {
          setMessage(result.message)
          return
        }
        setKind(null)
        router.push(`/admin/vouchers/${id}?toast=${copy[k].toast}`)
        router.refresh()
      } catch (error) {
        console.error(error)
        setMessage('אין תקשורת עם השרת. נסי שוב.')
      }
    })
  }

  const open = kind ? copy[kind] : null
  return (
    <>
      {kindsFor(status, archived).map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => { setReason(''); setKeptNumber(''); setMessage(null); setKind(k) }}
          className={`rounded-lg border px-4 py-2 text-sm ${copy[k].danger ? 'border-red-200 text-red-600' : 'border-blue-600 text-blue-700'}`}
        >
          {copy[k].button}
        </button>
      ))}
      {kind && open && (
        <div role="dialog" aria-modal="true" aria-label={open.title} className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6">
            <h2 className="text-lg font-bold text-gray-900">{open.title}</h2>
            <p className="text-sm text-gray-600">{open.body}</p>
            {kind === 'duplicate' && (
              <input dir="ltr" value={keptNumber} onChange={(e) => setKeptNumber(e.target.value)} placeholder="N.326" aria-label="מספר השובר שנשאר" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            )}
            {kind === 'archive' && (
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="סיבה (לא חובה)" rows={2} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            )}
            {message && <p role="alert" className="text-sm text-red-600">{message}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => confirm(kind)} disabled={pending} className={`rounded-lg px-4 py-2 text-sm text-white disabled:opacity-50 ${open.danger ? 'bg-red-600' : 'bg-blue-600'}`}>
                {pending ? 'רגע...' : 'אישור'}
              </button>
              <button type="button" onClick={() => setKind(null)} disabled={pending} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600">
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
