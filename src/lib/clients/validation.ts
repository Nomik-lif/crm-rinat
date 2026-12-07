import type { Database } from '@/types/database'

type ClientInsert = Database['public']['Tables']['clients']['Insert']

export type ClientFormValues = {
  first_name: string
  last_name: string
  gender: string
  phone: string
  email: string
  birth_daymonth: string
  birth_year: string
  address: string
  notes: string
  special_price: string
  alternative_names: string
  allow_marketing: boolean
  is_active: boolean
}

export const emptyClientForm: ClientFormValues = {
  first_name: '', last_name: '', gender: 'female', phone: '', email: '', birth_daymonth: '',
  birth_year: '', address: '', notes: '', special_price: '', alternative_names: '', allow_marketing: false, is_active: true,
}

export type ClientData = Pick<
  ClientInsert,
  | 'first_name' | 'last_name' | 'gender' | 'phone' | 'email' | 'birth_daymonth' | 'birth_year'
  | 'address' | 'notes' | 'special_price' | 'alternative_names' | 'allow_marketing' | 'is_active'
>

export type ClientFormErrors = Partial<Record<keyof ClientFormValues, string>>

const text = (value: string) => value.trim() || null

/** Normalizes D/M input to DD/MM; returns null for dates that do not exist (29/02 needs a leap or unknown year). */
function parseDayMonth(value: string, year: number | null): string | null {
  const match = /^(\d{1,2})[/.](\d{1,2})$/.exec(value)
  if (!match) return null
  const day = Number(match[1])
  const month = Number(match[2])
  // 2000 is a leap year, so an unknown year accepts 29/02
  const date = new Date(Date.UTC(year ?? 2000, month - 1, day))
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`
}

/** Comma-separated informal names into a list without blanks or repeats. */
export function splitNames(value: string): string[] {
  const names = value.split(/[,;\n]/).map((n) => n.trim()).filter(Boolean)
  return names.filter((n, i) => names.indexOf(n) === i)
}

/**
 * Turns raw form strings into database values, with Hebrew messages for what Rinat must fix.
 * Imported records are exempt from requirements the old data could not meet (last name).
 */
export function parseClientForm(
  v: ClientFormValues,
  options: { imported?: boolean } = {}
): { ok: true; data: ClientData } | { ok: false; errors: ClientFormErrors } {
  const errors: ClientFormErrors = {}

  if (!v.first_name.trim()) errors.first_name = 'נא למלא שם פרטי'
  if (!v.last_name.trim() && !options.imported) errors.last_name = 'נא למלא שם משפחה'
  if (!['female', 'male'].includes(v.gender)) errors.gender = 'נא לבחור מגדר'

  const email = text(v.email)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'כתובת הדוא״ל אינה תקינה'

  const yearText = v.birth_year.trim()
  let birthYear: number | null = null
  if (yearText) {
    const year = Number(yearText)
    if (/^\d{4}$/.test(yearText) && year >= 1900 && year <= new Date().getFullYear()) birthYear = year
    else errors.birth_year = 'שנת לידה אינה תקינה'
  }

  const dayMonthText = v.birth_daymonth.trim()
  const dayMonth = dayMonthText ? parseDayMonth(dayMonthText, birthYear) : null
  if (dayMonthText && !dayMonth) errors.birth_daymonth = 'תאריך לא תקין. יש להזין יום/חודש, למשל 03/05'

  const priceText = v.special_price.trim()
  if (priceText && !/^\d{1,7}$/.test(priceText)) errors.special_price = 'מחיר בשקלים שלמים בלבד'

  if (Object.keys(errors).length) return { ok: false, errors }

  return {
    ok: true,
    data: {
      first_name: v.first_name.trim(),
      last_name: v.last_name.trim(),
      gender: v.gender,
      phone: text(v.phone),
      email,
      birth_daymonth: dayMonth,
      birth_year: birthYear,
      address: text(v.address),
      notes: text(v.notes),
      special_price: priceText ? Number(priceText) : null,
      alternative_names: splitNames(v.alternative_names),
      allow_marketing: v.allow_marketing,
      is_active: v.is_active,
    },
  }
}

/** Consent timestamps change only when the consent itself changes. */
export function consentDates(
  previous: boolean,
  next: boolean,
  now: Date
): { marketing_consent_at?: string; marketing_revoked_at?: string | null } {
  if (previous === next) return {}
  return next
    ? { marketing_consent_at: now.toISOString(), marketing_revoked_at: null }
    : { marketing_revoked_at: now.toISOString() }
}
