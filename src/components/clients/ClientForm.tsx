'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import ComingSoon from '@/components/admin/ComingSoon'
import { ExpandableTextarea } from '@/components/ui/ExpandableText'
import { createClientRecord, findSimilarClients, updateClientRecord } from '@/lib/actions/clients'
import { inactiveLabel } from '@/lib/clients/labels'
import { samePhone, type ClientSummary } from '@/lib/clients/search'
import type { ClientFormValues } from '@/lib/clients/validation'

type TextKey = Exclude<keyof ClientFormValues, 'allow_marketing' | 'is_active'>

const baseInput = 'w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
const inputClass = `${baseInput} border-gray-300 bg-white`
// Same colours as the duplicate warning box
const warnClass = `${baseInput} border-amber-200 bg-amber-50`

/** Used for both new clients (no id) and editing (with id). */
export default function ClientForm({ id, initial, imported = false }: { id?: string; initial: ClientFormValues; imported?: boolean }) {
  const router = useRouter()
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [similar, setSimilar] = useState<ClientSummary[]>([])
  const [pending, startTransition] = useTransition()
  // Stays true after success so a second tap during navigation cannot save twice
  const [saved, setSaved] = useState(false)

  const set = <K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }))

  async function checkDuplicates() {
    const { first_name, last_name, phone } = values
    if (!phone.trim() && !(first_name.trim() && last_name.trim())) return setSimilar([])
    // A failed lookup only means no suggestion; it must not get in the way of saving
    setSimilar(await findSimilarClients({ first_name, last_name, phone }, id).catch(() => []))
  }

  // Derived from what is typed now, so it clears as soon as the number changes
  const duplicatePhone = samePhone(similar, values.phone)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setErrors({})
    startTransition(async () => {
      try {
        const result = id ? await updateClientRecord(id, values) : await createClientRecord(values)
        if (result.ok) {
          setSaved(true)
          router.push(`/admin/clients/${result.id}?toast=${id ? 'updated' : 'created'}`)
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

  function field(key: TextKey, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) {
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
        <input value={values[key]} onChange={(e) => set(key, e.target.value)} className={key === 'phone' && duplicatePhone ? warnClass : inputClass} {...extra} />
        {errors[key] && <span className="mt-1 block text-xs text-red-600">{errors[key]}</span>}
      </label>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-gray-100 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {field('first_name', 'שם פרטי *', { onBlur: checkDuplicates })}
        {field('last_name', imported ? 'שם משפחה' : 'שם משפחה *', { onBlur: checkDuplicates })}
        {field('alternative_names', 'שמות נוספים', { placeholder: 'כינויים, מופרדים בפסיק' })}
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">מגדר *</span>
          <select value={values.gender} onChange={(e) => set('gender', e.target.value)} className={inputClass}>
            <option value="female">אישה</option>
            <option value="male">גבר</option>
          </select>
        </label>
        {field('phone', 'טלפון', { type: 'tel', dir: 'ltr', onBlur: checkDuplicates })}
        {field('email', 'דוא״ל', { type: 'email', dir: 'ltr' })}
        {field('birth_daymonth', 'יום הולדת (יום/חודש)', { placeholder: '03/05', dir: 'ltr' })}
        {field('birth_year', 'שנת לידה', { inputMode: 'numeric', dir: 'ltr' })}
        {field('address', 'כתובת')}
        {field('special_price', 'מחיר אישי (₪)', { inputMode: 'numeric', dir: 'ltr' })}
        <ComingSoon label="מקור הפנייה" className="self-end" />
        <ComingSoon label="טלפון נוסף" />
        <ComingSoon label="תמונת פרופיל" />
        <ComingSoon label="לקוחות מקושרות" />
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-gray-700">הערות</span>
        <ExpandableTextarea title="הערות" value={values.notes} onChange={(v) => set('notes', v)} rows={3} className={inputClass} />
      </label>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={values.allow_marketing} onChange={(e) => set('allow_marketing', e.target.checked)} />
        אישור לקבלת דיוור שיווקי
      </label>
      {id && (
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={values.is_active} onChange={(e) => set('is_active', e.target.checked)} />
          {values.gender === 'male' ? 'לקוח פעיל' : 'לקוחה פעילה'}
        </label>
      )}

      {similar.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="mb-1 font-medium">{id ? 'לקוחות עם פרטים דומים:' : 'אולי הלקוחה כבר קיימת:'}</p>
          <ul className="space-y-1">
            {similar.map((c) => (
              <li key={c.id}>
                {/* New tab, so what was typed here is not lost */}
                <Link href={`/admin/clients/${c.id}`} target="_blank" className="underline">
                  {c.first_name} {c.last_name} (#{c.client_number})
                </Link>
                {!c.is_active && ` · ${inactiveLabel(c.gender)}`}
                {c.deleted_at && ' · בארכיון'}
              </li>
            ))}
          </ul>
        </div>
      )}

      {message && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={pending || saved} className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white disabled:bg-blue-300">
          {pending || saved ? 'שומר...' : 'שמירה'}
        </button>
        <Link href={id ? `/admin/clients/${id}` : '/admin/clients'} className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm text-gray-600">
          ביטול
        </Link>
      </div>
    </form>
  )
}
