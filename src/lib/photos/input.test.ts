import { describe, expect, it } from 'vitest'
import { fileProblem, googleImagesUrl } from './input'

const query = (first: string, last: string) => new URL(googleImagesUrl(first, last)).searchParams.get('q')

describe('picture input', () => {
  it('accepts JPG, PNG and WebP up to 20MB', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) expect(fileProblem({ type, size: 1000 })).toBeNull()
    expect(fileProblem({ type: 'image/heic', size: 1000 })).toBe('אפשר להעלות רק תמונות מסוג JPG, PNG או WebP')
    expect(fileProblem({ type: 'image/png', size: 21 * 1024 * 1024 })).toBe('הקובץ גדול מדי (עד 20MB)')
  })
  it('explains what to do when what was pasted or dropped is not a picture', () => {
    expect(fileProblem(null)).toBe('לא נמצאה תמונה. אפשר להעתיק את התמונה עצמה (לא את הקישור) ולנסות שוב')
  })
  it('searches Google Images for the full name, or both parts', () => {
    const url = new URL(googleImagesUrl(' Rinat ', 'Lifshits'))
    expect(url.origin + url.pathname).toBe('https://www.google.com/search')
    expect(url.searchParams.get('udm')).toBe('2')
    expect(url.searchParams.get('q')).toBe('"Rinat Lifshits" OR ("Rinat" "Lifshits")')
  })
  it('drops quotes inside a name so the search is not broken', () => {
    expect(query('דנה "דנוש"', 'לוי')).toBe('"דנה דנוש לוי" OR ("דנה דנוש" "לוי")')
  })
})
