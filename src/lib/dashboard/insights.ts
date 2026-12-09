import type { VoucherListRow } from '../vouchers/list'
import { jerusalemToday } from '../vouchers/status'
import { addDays, counted, isTestClient, monthOf, type DashClient, type DashTreatment } from './summary'
import { dateFormatter } from '@/lib/dates/formatter'

// Visit rhythm, client flow and the other gadgets. Everything here is a pure function over rows already loaded.

const DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')
const jerusalemDate = (iso: string) => dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(iso))
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY)

/** Median of a non-empty list: robust to one long break (a holiday) that would drag the mean. */
export function median(nums: number[]): number {
  const s = [...nums].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** Per client, the sorted list of treatment dates (YYYY-MM-DD in clinic time); archived and test rows are left out. */
function datesByClient(rows: DashTreatment[]): Map<string, string[]> {
  const map = new Map<string, string[]>()
  for (const t of counted(rows)) map.set(t.client_id, [...(map.get(t.client_id) ?? []), jerusalemDate(t.treatment_date)])
  map.forEach((d) => d.sort())
  return map
}

/** Real, active, not archived clients by id. */
const liveById = (clients: DashClient[]) =>
  new Map(clients.filter((c) => !c.deleted_at && !isTestClient(c)).map((c) => [c.id, c]))

const MIN_VISITS = 3
const RECENT_GAPS = 6
const MIN_LATE_DAYS = 7
const LATE_FRACTION = 0.1
/** A client unseen for longer than this is treated as gone, not as late. */
const GONE_AFTER_DAYS = 548

/**
 * Forecasts the next visit from the rhythm of past visits: needs at least 3 visits; the expected date
 * is the last visit plus the median of the (up to 6 most recent) gaps between visits.
 */
export function forecastNextVisit(dates: string[], minVisits = MIN_VISITS): { expected: string; medianGapDays: number; lastVisit: string } | null {
  const sorted = [...dates].sort()
  if (sorted.length < Math.max(minVisits, 2)) return null
  const recent = sorted.slice(-(RECENT_GAPS + 1))
  const gaps = recent.slice(1).map((d, i) => daysBetween(recent[i], d))
  const medianGapDays = median(gaps)
  const lastVisit = sorted[sorted.length - 1]
  return { expected: addDays(lastVisit, Math.round(medianGapDays)), medianGapDays, lastVisit }
}

/**
 * Clients who are overdue: today is later than the expected visit by more than the larger of 7 days
 * and 10% of their usual gap. Most recently overdue first (the likeliest to still come back).
 */
export function overdueClients(rows: DashTreatment[], clients: DashClient[], now: Date) {
  const today = jerusalemToday(now)
  const live = liveById(clients)
  const out: { client: DashClient; expected: string; daysLate: number; medianGapDays: number }[] = []
  datesByClient(rows).forEach((dates, id) => {
    const client = live.get(id)
    const f = client && forecastNextVisit(dates)
    if (!client || !f) return
    const daysLate = daysBetween(f.expected, today)
    const threshold = Math.max(MIN_LATE_DAYS, f.medianGapDays * LATE_FRACTION)
    if (daysLate > threshold && daysBetween(f.lastVisit, today) <= GONE_AFTER_DAYS) {
      out.push({ client, expected: f.expected, daysLate, medianGapDays: f.medianGapDays })
    }
  })
  return out.sort((a, b) => a.daysLate - b.daysLate)
}

const RETURNING_MIN_VISITS = 4
const SOON_DAYS = 7

/**
 * The "expected to return" gadget: clients with at least 4 visits whose expected date is within the next
 * 7 days or has passed. `daysLate` is negative or zero for those still ahead. Nearest first.
 */
export function returningClients(rows: DashTreatment[], clients: DashClient[], now: Date) {
  const today = jerusalemToday(now)
  const live = liveById(clients)
  const out: { client: DashClient; expected: string; daysLate: number }[] = []
  datesByClient(rows).forEach((dates, id) => {
    const client = live.get(id)
    // Two treatments on one day are one visit
    const f = client && forecastNextVisit(Array.from(new Set(dates)), RETURNING_MIN_VISITS)
    if (!client || !f || daysBetween(f.lastVisit, today) > GONE_AFTER_DAYS) return
    const daysLate = daysBetween(f.expected, today)
    if (daysLate >= -SOON_DAYS) out.push({ client, expected: f.expected, daysLate })
  })
  return out.sort((a, b) => a.daysLate - b.daysLate)
}

/** Active clients whose last treatment was 3 to 6 months ago: a "bring back" list. */
export function lapsedClients(rows: DashTreatment[], clients: DashClient[], now: Date, minVisits = 1) {
  const today = jerusalemToday(now)
  const live = liveById(clients)
  const out: { client: DashClient; lastVisit: string; daysSince: number }[] = []
  datesByClient(rows).forEach((dates, id) => {
    const client = live.get(id)
    // Two treatments on one day are one visit
    if (!client || new Set(dates).size < minVisits) return
    const lastVisit = dates[dates.length - 1]
    const daysSince = daysBetween(lastVisit, today)
    if (daysSince >= 90 && daysSince <= 180) out.push({ client, lastVisit, daysSince })
  })
  return out.sort((a, b) => a.daysSince - b.daysSince)
}

const previousMonthKey = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 2, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

/** Real clients created this month and last month. */
export function newClientCounts(clients: DashClient[], now: Date) {
  const month = jerusalemToday(now).slice(0, 7)
  // Imported clients are old clients entered late, not new ones
  const real = clients.filter((c) => !c.deleted_at && !isTestClient(c) && !c.import_source)
  const inMonth = (key: string) => real.filter((c) => jerusalemDate(c.created_at).slice(0, 7) === key).length
  return { thisMonth: inMonth(month), lastMonth: inMonth(previousMonthKey(month)) }
}

/** This month's clients split into first-ever visits and returning clients. */
export function newVsReturning(rows: DashTreatment[], now: Date) {
  const month = jerusalemToday(now).slice(0, 7)
  let fresh = 0
  let returning = 0
  datesByClient(rows).forEach((dates) => {
    if (!dates.some((d) => d.slice(0, 7) === month)) return
    if (dates[0].slice(0, 7) === month) fresh++
    else returning++
  })
  return { fresh, returning }
}

/** This month's treatments by payment method, biggest first. */
export function paymentSplit(rows: DashTreatment[], now: Date): { method: string; count: number }[] {
  const month = monthOf(now.toISOString())
  const counts = new Map<string, number>()
  for (const t of counted(rows)) {
    if (monthOf(t.treatment_date) !== month) continue
    const method = t.payment_method ?? 'unknown'
    counts.set(method, (counts.get(method) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([method, count]) => ({ method, count })).sort((a, b) => b.count - a.count)
}

/**
 * Treatments per weekday (Sunday first) and the 5 busiest hours, over the loaded history.
 * Imported records carry no real time (they were all stamped 12:00), so those are left out of the hours only.
 */
export function busiestTimes(rows: DashTreatment[]) {
  const weekdays = [0, 0, 0, 0, 0, 0, 0]
  const hours = new Map<number, number>()
  const hourFormat = dateFormatter('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hour12: false })
  const timeFormat = dateFormatter('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: false })
  for (const t of counted(rows)) {
    weekdays[new Date(`${jerusalemDate(t.treatment_date)}T00:00:00Z`).getUTCDay()]++
    const hour = Number(hourFormat.format(new Date(t.treatment_date))) % 24
    if (t.imported && timeFormat.format(new Date(t.treatment_date)) === '12:00') continue
    hours.set(hour, (hours.get(hour) ?? 0) + 1)
  }
  const topHours = Array.from(hours.entries())
    .map(([hour, count]) => ({ hour, count }))
    .sort((a, b) => b.count - a.count || a.hour - b.hour)
    .slice(0, 5)
  return { weekdays, topHours }
}

/** Average price of treatments that have a price, this month against last month (null when none). */
export function averagePrice(rows: DashTreatment[], now: Date) {
  const month = monthOf(now.toISOString())
  const avg = (key: string) => {
    const prices = counted(rows).filter((t) => t.price !== null && monthOf(t.treatment_date) === key).map((t) => t.price as number)
    return prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null
  }
  return { thisMonth: avg(month), lastMonth: avg(previousMonthKey(month)) }
}

/** Voucher numbers: active ones (count and total value) and how many were ordered this month. */
export function voucherStats(rows: VoucherListRow[], now: Date) {
  const today = jerusalemToday(now)
  const month = today.slice(0, 7)
  const latest = new Map<string, number>()
  for (const r of rows) latest.set(r.id, Math.max(latest.get(r.id) ?? 0, r.version))
  const current = rows.filter((r) => r.version === latest.get(r.id) && !r.deleted_at)
  const active = current.filter((r) => r.status === 'new' && !(r.expiry_date && r.expiry_date < today))
  return {
    activeCount: active.length,
    activeValue: active.reduce((sum, r) => sum + (r.amount ?? 0), 0),
    issuedThisMonth: current.filter((r) => r.date_ordered?.slice(0, 7) === month).length,
  }
}

/** The most recent treatments of real clients, newest first. */
export const recentTreatments = (rows: DashTreatment[], limit = 5) =>
  [...counted(rows)].sort((a, b) => b.treatment_date.localeCompare(a.treatment_date)).slice(0, limit)

/** Treatments from the last 7 days with no summary or notes written yet, newest first. */
export function missingNotesThisWeek(rows: DashTreatment[], now: Date): DashTreatment[] {
  const today = jerusalemToday(now)
  return counted(rows)
    .filter((t) => {
      const age = daysBetween(jerusalemDate(t.treatment_date), today)
      return !(t.notes ?? '').trim() && age >= 0 && age < 7
    })
    .sort((a, b) => b.treatment_date.localeCompare(a.treatment_date))
}
