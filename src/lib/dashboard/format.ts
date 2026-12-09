import { dateFormatter } from '../dates/formatter'

export const money = (n: number) => `₪${n.toLocaleString('en-US')}`

/** Hebrew month name of a `YYYY-MM` key. */
export const monthName = (key: string) =>
  dateFormatter('he-IL', { timeZone: 'UTC', month: 'long' }).format(new Date(`${key}-01T00:00:00Z`))

/** Short date of a stored timestamp, in the clinic's time zone. */
export const day = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))
