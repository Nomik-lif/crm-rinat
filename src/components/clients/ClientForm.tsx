'use client'

import Link from '@/components/ui/AppLink'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { genderColors } from '@/lib/clients/labels'
import ComingSoon from '@/components/admin/ComingSoon'
import { ExpandableTextarea } from '@/components/ui/ExpandableText'
import { createClientRecord, findSimilarClients, updateClientRecord } from '@/lib/actions/clients'
import { samePhone, type ClientSummary } from '@/lib/clients/search'
import type { ClientFormValues } from '@/lib/clients/validation'

type TextKey = Exclude<keyof ClientFormValues, 'allow_marketing'>

const baseInput = 'w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
const inputClass = `${baseInput} border-gray-300 bg-white`
// Same colours as the duplicate warning box
const warnClass = `${baseInput} border-amber-200 bg-amber-50`

/** Used for both new clients (no id) and editing (with id). */
export default function ClientForm({ id, initial }: { id?: string; initial: ClientFormValues }) {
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
    const { first_name, last_name, phone, phone2 } = values
    if (!phone.trim() && !phone2.trim() && !(first_name.trim() && last_name.trim())) return setSimilar([])
    // A failed lookup only means no suggestion; it must not get in the way of saving
    setSimilar(await findSimilarClients({ first_name, last_name, phone, phone2 }, id).catch(() => []))
  }

  // Derived from what is typed now, so it clears as soon as the number changes
  const duplicate = (key: TextKey) => (key === 'phone' || key === 'phone2') && samePhone(similar, values[key])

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

  // On a new client the two mandatory name marks stand out in red
  const required = (label: string) => (id ? `${label} *` : <>{label} <span className="text-red-600">*</span></>)

  function field(key: TextKey, label: React.ReactNode, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, place = '') {
    return (
      <label className={`block ${place}`}>
        <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
        <input value={values[key]} onChange={(e) => set(key, e.target.value)} className={duplicate(key) ? warnClass : inputClass} {...extra} />
        {errors[key] && <span className="mt-1 block text-xs text-red-600">{errors[key]}</span>}
      </label>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-gray-100 bg-white p-5">
      <div className="grid gap-4 sm:grid-flow-row-dense sm:grid-cols-2">
        {field('first_name', required('שם פרטי'), { onBlur: checkDuplicates })}
        {field('last_name', required('שם משפחה'), { onBlur: checkDuplicates })}
        {field('alternative_names', 'שמות נוספים', { placeholder: 'כינויים, מופרדים בפסיק' })}
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-gray-700">מגדר *</span>
          <select value={values.gender} onChange={(e) => set('gender', e.target.value)} className={`${inputClass} ${genderColors[values.gender] ?? ''}`}>
            <option value="female">אישה</option>
            <option value="male">גבר</option>
          </select>
        </label>
        {field('phone', 'טלפון', { type: 'tel', dir: 'ltr', onBlur: checkDuplicates })}
        {/* Under the first phone, in the same column */}
        {field('phone2', 'טלפון נוסף', { type: 'tel', dir: 'ltr', onBlur: checkDuplicates }, 'sm:col-start-1')}
        {field('email', 'דוא״ל', { type: 'email', dir: 'ltr' })}
        {field('birth_daymonth', 'יום הולדת (יום/חודש)', { placeholder: '03/05', dir: 'ltr' })}
        {field('birth_year', 'שנת לידה', { inputMode: 'numeric', dir: 'ltr' })}
        {field('address', 'כתובת')}
        {/* A personal price is set later, by editing the client */}
        {id && field('special_price', 'מחיר אישי (₪)', { inputMode: 'numeric', dir: 'ltr' })}
        <ComingSoon label="מקור הפנייה" className="self-end" />
        <p className="self-end text-xs text-gray-500">תמונת פרופיל מוסיפים בכרטיס הלקוחה, אחרי השמירה.</p>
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
        <button type="submit" disabled={pending || saved} className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:bg-green-300">
          {pending || saved ? 'שומר...' : 'שמירה'}
        </button>
        <Link href={id ? `/admin/clients/${id}` : '/admin/clients'} className="rounded-lg border border-red-400 px-5 py-2.5 text-sm text-gray-600 hover:bg-red-50">
          ביטול
        </Link>
      </div>
    </form>
  )
}
