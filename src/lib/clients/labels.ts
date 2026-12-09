import { dateFormatter } from '@/lib/dates/formatter'

export const genderLabels: Record<string, string> = { female: 'אישה', male: 'גבר', other: 'אחר' }

/** A very light background that tells the genders apart at a glance; anything else stays as it is. */
export const genderColors: Record<string, string> = { female: '!bg-pink-50', male: '!bg-blue-50' }

/** Marketing consent, worded so it fits every gender. An empty value means no consent. */
export const consentLabel = (allowed: boolean | null) => (allowed ? 'מאושר' : 'לא מאושר')

/** Age by calendar year only (the birthday itself is often unknown), so it is shown as approximate. */
export function approximateAge(birthYear: number | null, today: string): number | null {
  const age = birthYear === null ? -1 : Number(today.slice(0, 4)) - birthYear
  return age >= 0 ? age : null
}

export const formatDate = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))
