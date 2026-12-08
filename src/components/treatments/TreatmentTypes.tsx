'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { saveTreatmentType } from '@/lib/actions/treatment-types'
import type { TypeOption } from '@/lib/treatments/rules'
import type { TypeFormValues } from '@/lib/treatments/validation'

const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
const empty: TypeFormValues = { name: '', default_price: '', duration_minutes: '', is_active: true }

/** List of treatment types with an in-place add and edit form. */
export default function TreatmentTypes({ types }: { types: TypeOption[] }) {
  const router = useRouter()
  // null = form closed; '' = adding; otherwise the id being edited
  const [editing, setEditing] = useState<string | null>(null)
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<string | null>(null)
  const [showInactive, setShowInactive] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (!confirmation) return
    const timer = setTimeout(() => setConfirmation(null), 3500)
    return () => clearTimeout(timer)
  }, [confirmation])

  function open(type?: TypeOption) {
    setEditing(type?.id ?? '')
    setValues(
      type
        ? {
            name: type.name,
            default_price: type.default_price?.toString() ?? '',
            duration_minutes: type.duration_minutes?.toString() ?? '',
            is_active: type.is_active,
          }
        : empty
    )
    setErrors({})
    setMessage(null)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setMessage(null)
    setErrors({})
    startTransition(async () => {
      try {
        const result = await saveTreatmentType(values, editing || undefined)
        if (!result.ok) {
          setMessage(result.message)
          setErrors(result.errors ?? {})
          return
        }
        setConfirmation(editing ? 'השינויים נשמרו' : 'סוג הטיפול נוסף')
        setEditing(null)
        router.refresh()
      } catch (error) {
        console.error(error)
        setMessage('אין תקשורת עם השרת. הפרטים שהקלדת נשמרו בטופס, נסי שוב.')
      }
    })
  }

  function field(key: 'name' | 'default_price' | 'duration_minutes', label: string, numeric = false) {
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-gray-700">{label}</span>
        <input
          value={values[key]}
          onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
          className={inputClass}
          {...(numeric ? { inputMode: 'numeric' as const, dir: 'ltr' } : {})}
        />
        {errors[key] && <span className="mt-1 block text-xs text-red-600">{errors[key]}</span>}
      </label>
    )
  }

  const visible = types.filter((t) => showInactive || t.is_active)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">🌿 סוגי טיפולים</h1>
        <button type="button" onClick={() => open()} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
          סוג טיפול חדש
        </button>
      </div>

      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
        כולל לא פעילים
      </label>

      {editing !== null && (
        <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-blue-100 bg-white p-5">
          <div className="grid gap-4 sm:grid-cols-3">
            {field('name', 'שם *')}
            {field('default_price', 'מחיר רגיל (₪)', true)}
            {field('duration_minutes', 'אורך (דקות)', true)}
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input type="checkbox" checked={values.is_active} onChange={(e) => setValues((v) => ({ ...v, is_active: e.target.checked }))} />
              פעיל
            </label>
          )}
          {message && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:bg-green-300">
              {pending ? 'שומר...' : 'שמירה'}
            </button>
            <button type="button" onClick={() => setEditing(null)} disabled={pending} className="rounded-lg border border-red-400 px-5 py-2.5 text-sm text-gray-600 hover:bg-red-50">
              ביטול
            </button>
          </div>
        </form>
      )}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-gray-100 bg-white p-5 text-sm text-gray-500">אין עדיין סוגי טיפולים להצגה.</p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-white">
          {visible.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {t.name}
                  {!t.is_active && <span className="ms-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs">לא פעיל</span>}
                </p>
                <p className="text-xs text-gray-500">
                  {t.default_price !== null ? `₪${t.default_price}` : 'ללא מחיר'} ·{' '}
                  {t.duration_minutes !== null ? `${t.duration_minutes} דקות` : 'ללא אורך'}
                </p>
              </div>
              <button type="button" onClick={() => open(t)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700">
                עריכה
              </button>
            </li>
          ))}
        </ul>
      )}

      {confirmation && (
        <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-green-700 px-5 py-3 text-sm text-white shadow-lg">
          {confirmation}
        </div>
      )}
    </div>
  )
}
