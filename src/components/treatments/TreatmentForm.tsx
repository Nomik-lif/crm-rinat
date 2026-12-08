'use client'

import Link from '@/components/ui/AppLink'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { createTreatment, updateTreatment } from '@/lib/actions/treatments'
import { ExpandableTextarea } from '@/components/ui/ExpandableText'
import VoucherPicker from '@/components/vouchers/VoucherPicker'
import {
  dateWarning, paymentLabels, prefill, priceWarning, referencePrice, type TypeOption,
} from '@/lib/treatments/rules'
import type { TreatmentFormValues } from '@/lib/treatments/validation'
import type { VoucherListRow } from '@/lib/vouchers/list'

const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100'

type Props = {
  clientId: string
  treatmentId?: string
  initial: TreatmentFormValues
  types: TypeOption[]
  specialPrice: number | null
  locked?: boolean
  /** An imported treatment may have no price or payment method. */
  imported?: boolean
  /** Every voucher (one row per version), for choosing the voucher that pays for this treatment. */
  vouchers: VoucherListRow[]
  /** The voucher this treatment already used, if any. It is shown but cannot be changed here. */
  linkedVoucher?: { id: string; number: string } | null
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

/** Used for both new treatments (no treatmentId) and editing. Warnings never disable saving. */
export default function TreatmentForm({ clientId, treatmentId, initial, types, specialPrice, locked = false, imported = false, vouchers, linkedVoucher = null }: Props) {
  const router = useRouter()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  // Stays true after success so a second tap during navigation cannot save twice
  const [saved, setSaved] = useState(false)

  const set = (key: keyof TreatmentFormValues, value: string) => setValues((v) => ({ ...v, [key]: value }))
  const selected = types.find((t) => t.id === values.treatment_type_id)

  /** Choosing a type replaces length and price, even if they were typed (price stays when locked). */
  function chooseType(id: string) {
    const type = types.find((t) => t.id === id)
    setValues((v) => {
      if (!type) return { ...v, treatment_type_id: id }
      const filled = prefill(specialPrice, type)
      return {
        ...v,
        treatment_type_id: id,
        duration_minutes: filled.duration_minutes,
        price: locked ? v.price : filled.price,
      }
    })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setErrors({})
    startTransition(async () => {
      try {
        const result = treatmentId
          ? await updateTreatment(clientId, treatmentId, values)
          : await createTreatment(clientId, values)
        if (result.ok) {
          setSaved(true)
          // A saved treatment whose voucher could not be used gets its own message instead of the normal one
          const toast = 'notice' in result ? 'treatment_voucher_not_claimed' : treatmentId ? 'treatment_updated' : 'treatment_created'
          router.push(`/admin/clients/${clientId}?toast=${toast}`)
          router.refresh()
        } else {
          setMessage(result.message)
          setErrors(result.errors ?? {})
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
        <Labelled label="סוג טיפול *" error={errors.treatment_type_id}>
          <select value={values.treatment_type_id} onChange={(e) => chooseType(e.target.value)} className={inputClass}>
            <option value="">בחרי...</option>
            {types.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </Labelled>
        <Labelled label="תאריך ושעה *" error={errors.date} warning={dateWarning(values.date, new Date())}>
          <input type="datetime-local" dir="ltr" value={values.date} onChange={(e) => set('date', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled label="אורך (דקות)" error={errors.duration_minutes}>
          <input inputMode="numeric" dir="ltr" value={values.duration_minutes} onChange={(e) => set('duration_minutes', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled label={imported ? "מחיר (₪)" : "מחיר (₪) *"} error={errors.price} warning={priceWarning(values.price, referencePrice(specialPrice, selected))}>
          <input inputMode="numeric" dir="ltr" disabled={locked} value={values.price} onChange={(e) => set('price', e.target.value)} className={inputClass} />
        </Labelled>
        <Labelled label={imported ? "אמצעי תשלום" : "אמצעי תשלום *"} error={errors.payment_method}>
          <select disabled={locked} value={values.payment_method} onChange={(e) => set('payment_method', e.target.value)} className={inputClass}>
            {imported && <option value="">לא ידוע</option>}
            {Object.entries(paymentLabels).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Labelled>
        <Labelled label="שילם/ה מישהו אחר (שם)">
          <input value={values.payer_name} onChange={(e) => set('payer_name', e.target.value)} className={inputClass} />
        </Labelled>
      </div>

      {values.payment_method === 'voucher' && (
        <div className="space-y-1">
          <span className="block text-sm font-medium text-gray-700">שובר</span>
          {linkedVoucher ? (
            <p className="text-sm text-gray-900">
              הטיפול שולם בשובר <Link href={`/admin/vouchers/${linkedVoucher.id}`} dir="ltr" className="text-blue-600 underline">{linkedVoucher.number}</Link>
            </p>
          ) : (
            <VoucherPicker vouchers={vouchers} value={values.voucher_id} onChange={(id) => set('voucher_id', id)} />
          )}
        </div>
      )}

      <Labelled label="סיכום והערות:">
        <ExpandableTextarea title="סיכום והערות" value={values.notes} onChange={(v) => set('notes', v)} rows={4} className={inputClass} />
      </Labelled>

      {locked && <p className="text-xs text-gray-500">המחיר ואמצעי התשלום נעולים.</p>}
      {message && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={pending || saved} className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:bg-green-300">
          {pending || saved ? 'שומר...' : 'שמירה'}
        </button>
        <Link href={`/admin/clients/${clientId}`} className="rounded-lg border border-red-400 px-5 py-2.5 text-sm text-gray-600 hover:bg-red-50">
          ביטול
        </Link>
      </div>
    </form>
  )
}
