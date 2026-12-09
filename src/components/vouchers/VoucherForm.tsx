'use client'

import Link from '@/components/ui/AppLink'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import PartyField from '@/components/vouchers/PartyField'
import { createVoucher, createVoucherVersion } from '@/lib/actions/vouchers'
import type { ClientSummary } from '@/lib/clients/search'
import TypeField from '@/components/vouchers/TypeField'
import { defaultAmountForType, type VoucherTypeOption } from '@/lib/vouchers/type-price'
import { statusLabels } from '@/lib/vouchers/status'
import { emptyVoucherForm, type VoucherFormValues } from '@/lib/vouchers/validation'
import { voucherWarnings } from '@/lib/vouchers/warnings'

const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100'

type Props = {
  /** Present when adding a version to an existing voucher: the number and order date are then fixed. */
  voucherId?: string
  initial?: VoucherFormValues
  clients: ClientSummary[]
  types: VoucherTypeOption[]
}

function Labelled({ label, error, warning, children }: { label: string; error?: string; warning?: string | null; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
      {warning && <span className="mt-1 block rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs text-amber-900">{warning}</span>}
    </label>
  )
}

/** New voucher (no voucherId) or a new version of one. Warnings are shown under the fields and never disable saving. */
export default function VoucherForm({ voucherId, initial = emptyVoucherForm, clients, types }: Props) {
  const router = useRouter()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [existingId, setExistingId] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  // Stays true after success so a second tap during navigation cannot save twice
  const [saved, setSaved] = useState(false)

  const set = (key: keyof VoucherFormValues, value: string) => setValues((v) => ({ ...v, [key]: value }))
  const warn = voucherWarnings(values)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setErrors({})
    setExistingId(null)
    startTransition(async () => {
      try {
        const result = voucherId ? await createVoucherVersion(voucherId, values) : await createVoucher(values, initial.voucher_number || undefined)
        if (result.ok) {
          setSaved(true)
          router.push(`/admin/vouchers/${result.id}?toast=${voucherId ? 'voucher_updated' : 'voucher_created'}`)
        } else {
          setMessage(result.message)
          setErrors(result.errors ?? {})
          setExistingId(result.existingId ?? null)
        }
      } catch (error) {
        console.error(error)
        setMessage('אין תקשורת עם השרת. הפרטים שהקלדת נשמרו בטופס, נסי שוב.')
      }
    })
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-gray-100 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="מספר שובר (ריק = המספר הבא)" error={errors.voucher_number} warning={voucherId ? null : warn.voucher_number}>
          <input dir="ltr" disabled={!!voucherId} value={values.voucher_number} onChange={(e) => set('voucher_number', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled label="תאריך הזמנה" error={errors.date_ordered}>
          <input type="date" dir="ltr" disabled={!!voucherId} value={values.date_ordered} onChange={(e) => set('date_ordered', e.target.value)} className={inputClass} />
        </Labelled>
        <PartyField
          label="למי (מקבל/ת השובר)"
          name={values.receiver_name}
          clientId={values.receiver_client_id}
          clients={clients}
          warning={warn.receiver_name}
          onChange={(name, id) => setValues((v) => ({ ...v, receiver_name: name, receiver_client_id: id }))}
        />
        <PartyField
          label="ממי (משלם/ת)"
          name={values.payer_name}
          clientId={values.payer_client_id}
          clients={clients}
          onChange={(name, id) => setValues((v) => ({ ...v, payer_name: name, payer_client_id: id }))}
        />
        <Labelled label="סוג שובר">
          <TypeField
            value={values.voucher_type}
            names={types.map((t) => t.name)}
            onChange={(v) => set('voucher_type', v)}
            // Choosing a known type fills its default price, like the treatment form
            onPick={(name) =>
              setValues((v) => ({ ...v, voucher_type: name, amount: defaultAmountForType(types, name) ?? v.amount }))
            }
          />
        </Labelled>
        <Labelled label="סכום (₪)" error={errors.amount} warning={warn.amount}>
          <input inputMode="decimal" dir="ltr" value={values.amount} onChange={(e) => set('amount', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled label="תוקף עד" error={errors.expiry_date} warning={warn.expiry_date}>
          <input type="date" dir="ltr" value={values.expiry_date} onChange={(e) => set('expiry_date', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled
          label="סטטוס"
          error={errors.status}
          warning={initial.status === 'used' && values.status !== 'used' ? 'השובר לא יסומן כנוצל, והקשר לטיפול שבו מומש יוסר.' : null}
        >
          <select
            value={values.status}
            // A redemption date belongs only to a used voucher
            onChange={(e) => setValues((v) => ({ ...v, status: e.target.value, used_on: e.target.value === 'used' ? v.used_on : '' }))}
            className={inputClass}
          >
            <option value="">— ריק (זמין) —</option>
            <option value="new">{statusLabels.new}</option>
            <option value="used">{statusLabels.used}</option>
            <option value="cancelled">{statusLabels.cancelled}</option>
            {initial.status === 'duplicate' && <option value="duplicate">{statusLabels.duplicate}</option>}
          </select>
        </Labelled>
        {/* A new voucher has not been redeemed yet, so its form has no redemption date */}
        {voucherId && (
          <Labelled label="תאריך מימוש" error={errors.used_on}>
            <input type="date" dir="ltr" disabled={values.status !== 'used'} value={values.used_on} onChange={(e) => set('used_on', e.target.value)} className={inputClass} />
          </Labelled>
        )}
      </div>

      <Labelled label="תוכן השובר (הקדשה וברכה)">
        <textarea value={values.content} onChange={(e) => set('content', e.target.value)} rows={4} className={inputClass} />
      </Labelled>
      <Labelled label="הערות">
        <textarea value={values.notes} onChange={(e) => set('notes', e.target.value)} rows={3} className={inputClass} />
      </Labelled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labelled label="קישור ל-PDF" warning={warn.pdf_url}>
          <input dir="ltr" value={values.pdf_url} onChange={(e) => set('pdf_url', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled label="קישור לתמונה (JPG)" warning={warn.jpg_url}>
          <input dir="ltr" value={values.jpg_url} onChange={(e) => set('jpg_url', e.target.value)} className={inputClass} />
        </Labelled>
      </div>

      {message && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
          {existingId && (
            <Link href={`/admin/vouchers/${existingId}/new-version`} className="ms-3 font-medium text-blue-700 underline">
              הוספת גרסה חדשה לשובר הקיים
            </Link>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={pending || saved} className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:bg-green-300">
          {pending || saved ? 'שומר...' : 'שמירה'}
        </button>
        <Link href={voucherId ? `/admin/vouchers/${voucherId}` : '/admin/vouchers'} className="rounded-lg border border-red-400 px-5 py-2.5 text-sm text-gray-600 hover:bg-red-50">
          ביטול
        </Link>
      </div>
    </form>
  )
}
