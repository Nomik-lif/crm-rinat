import { PHOTO } from './geometry'

const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** The Hebrew reason a chosen, dropped or pasted file cannot be used, or null when it can. */
export function fileProblem(file: { type: string; size: number } | null): string | null {
  if (!file) return 'לא נמצאה תמונה. אפשר להעתיק את התמונה עצמה (לא את הקישור) ולנסות שוב'
  if (!TYPES.includes(file.type)) return 'אפשר להעלות רק תמונות מסוג JPG, PNG או WebP'
  if (file.size > PHOTO.maxBytes) return 'הקובץ גדול מדי (עד 20MB)'
  return null
}

/** Google Images for the exact full name, or both exact parts. Only the name is sent. */
export function googleImagesUrl(firstName: string, lastName: string): string {
  const clean = (value: string) => value.replace(/"/g, '').trim()
  const first = clean(firstName)
  const last = clean(lastName)
  const query = `"${first} ${last}" OR ("${first}" "${last}")`
  return `https://www.google.com/search?${new URLSearchParams({ udm: '2', q: query })}`
}
