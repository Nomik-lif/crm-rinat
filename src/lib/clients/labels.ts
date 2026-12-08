import { dateFormatter } from '@/lib/dates/formatter'

export const genderLabels: Record<string, string> = { female: 'אישה', male: 'גבר', other: 'אחר' }

/** A very light background that tells the genders apart at a glance; anything else stays as it is. */
export const genderColors: Record<string, string> = { female: '!bg-pink-50', male: '!bg-blue-50' }


export const formatDate = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))
