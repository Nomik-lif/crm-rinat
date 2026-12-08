import { addDays } from '../dashboard/summary'
import { jerusalemToday } from '../vouchers/status'
import type { Period } from './intents'

// The time period is read from the words by fixed rules, which is more dependable than asking the model.

const MONTHS = ['ינואר', 'פברואר', 'מרץ|מרס', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר']
const END = '(?=$|[\\s?!.,])'

export function detectPeriod(question: string): Period | null {
  if (/חודש (ש)?עבר|חודש הקודם/.test(question)) return 'last_month'
  if (/שנה שעברה|שנה הקודמת|אשתקד/.test(question)) return 'last_year'
  if (/השבוע|בשבוע הזה/.test(question)) return 'this_week'
  if (/החודש|בחודש הזה/.test(question)) return 'this_month'
  if (/השנה|שנה הזאת|שנה הזו/.test(question)) return 'this_year'
  const month = MONTHS.findIndex((name) => new RegExp(`(^|\\s)(ב|מ|ל|ב-|בחודש |חודש |מחודש )?(${name})${END}`).test(question))
  return month < 0 ? null : (`month:${month + 1}` as Period)
}

const dmy = (iso: string) => iso.split('-').reverse().map(Number).join('/')
const pad = (n: number) => String(n).padStart(2, '0')

/** Inclusive YYYY-MM-DD range in clinic time, with a Hebrew label for the answer. */
export function periodRange(period: Period, now: Date): { from: string; to: string; label: string } {
  const today = jerusalemToday(now)
  const [year, month] = today.split('-').map(Number)
  const monthRange = (y: number, m: number, label: string) => {
    const last = new Date(Date.UTC(y, m, 0))
    const key = `${last.getUTCFullYear()}-${pad(last.getUTCMonth() + 1)}`
    return { from: `${key}-01`, to: `${key}-${pad(last.getUTCDate())}`, label }
  }
  const yearRange = (y: number, label: string) => ({ from: `${y}-01-01`, to: `${y}-12-31`, label })
  switch (period) {
    case 'this_week': {
      const from = addDays(today, -new Date(`${today}T00:00:00Z`).getUTCDay())
      const to = addDays(from, 6)
      return { from, to, label: `השבוע (${dmy(from)} - ${dmy(to)})` }
    }
    case 'this_month': return monthRange(year, month, 'החודש')
    case 'last_month': return monthRange(year, month - 1, 'בחודש שעבר')
    case 'this_year': return yearRange(year, 'השנה')
    case 'last_year': return yearRange(year - 1, 'בשנה שעברה')
    default: {
      const m = Number(period.slice('month:'.length))
      // A month still ahead of us means the one in the previous year
      const y = m <= month ? year : year - 1
      return monthRange(y, m, `ב-${m}/${y}`)
    }
  }
}
