import type { VoucherListRow } from '../vouchers/list'
import { jerusalemToday } from '../vouchers/status'
import { dateFormatter } from '@/lib/dates/formatter'

/** The client fields the dashboard needs. */
export type DashClient = {
  created_at: string
  id: string
  first_name: string
  import_source: string | null
  last_name: string
  phone: string | null
  phone2?: string | null
  birth_daymonth: string | null
  deleted_at: string | null
  has_questionnaire: boolean
}

/** The treatment fields the dashboard needs. */
export type DashTreatment = {
  id: string
  client_id: string
  client_name: string
  notes: string | null
  treatment_date: string
  price: number | null
  payment_method: string | null
  treatment_type_id: string | null
  deleted_at: string | null
  client_is_test: boolean
  /** True for rows brought in from the old records */
  imported?: boolean
}

/** Test clients are named with the XXX_ prefix and stay out of every number and alert. */
export const isTestClient = (c: { first_name: string }) => c.first_name.startsWith('XXX_')

/** A client who should appear in alerts: real and not archived. */
const isLiveClient = (c: DashClient) => !c.deleted_at && !isTestClient(c)

const DAY = 86_400_000
const pad = (n: number) => String(n).padStart(2, '0')

/** Adds days to a YYYY-MM-DD date (calendar arithmetic, no time zones involved). */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d) + days * DAY)
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`
}

/** Clients whose birthday falls from today through the next 6 days, soonest first. */
export function birthdaysThisWeek(clients: DashClient[], now: Date): DashClient[] {
  const today = jerusalemToday(now)
  const order = new Map<string, number>()
  for (let i = 0; i < 7; i++) {
    const [, m, d] = addDays(today, i).split('-')
    order.set(`${d}/${m}`, i)
  }
  return clients
    .filter((c) => isLiveClient(c) && c.birth_daymonth && order.has(c.birth_daymonth))
    .sort((a, b) => (order.get(a.birth_daymonth as string) ?? 0) - (order.get(b.birth_daymonth as string) ?? 0))
}

// Imported records may lack details by nature, so they raise no missing-detail reminders

/** Real clients with no phone number (the card cannot be reached or messaged). */
export const missingPhone = (clients: DashClient[]): DashClient[] =>
  clients.filter((c) => isLiveClient(c) && !c.import_source && !(c.phone ?? '').trim() && !(c.phone2 ?? '').trim())

/** Real clients with no medical questionnaire on file. */
export const missingQuestionnaire = (clients: DashClient[]): DashClient[] =>
  clients.filter((c) => isLiveClient(c) && !c.import_source && !c.has_questionnaire)

/**
 * New vouchers (latest version only, not archived) that expire within 7 or 30 days, or already expired.
 * The 30-day list includes the 7-day ones. Soonest expiry first.
 */
export function expiringVouchers(rows: VoucherListRow[], now: Date) {
  const today = jerusalemToday(now)
  const in7 = addDays(today, 7)
  const in30 = addDays(today, 30)
  const latest = new Map<string, number>()
  for (const r of rows) latest.set(r.id, Math.max(latest.get(r.id) ?? 0, r.version))
  const open = rows
    .filter((r) => r.status === 'new' && !r.deleted_at && r.expiry_date && r.version === latest.get(r.id))
    .sort((a, b) => (a.expiry_date as string).localeCompare(b.expiry_date as string))
  const expiry = (r: VoucherListRow) => r.expiry_date as string
  return {
    within7: open.filter((r) => expiry(r) >= today && expiry(r) <= in7),
    within30: open.filter((r) => expiry(r) >= today && expiry(r) <= in30),
    expired: open.filter((r) => expiry(r) < today),
  }
}

export const monthOf = (iso: string) => dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(iso)).slice(0, 7)

/** Treatments that count: not archived, not a test client's. */
export const counted = (rows: DashTreatment[]) => rows.filter((t) => !t.deleted_at && !t.client_is_test)

/**
 * Money received per month for the last `months` months, oldest first (empty months show 0).
 * Treatments paid by voucher or package bring no new money: they were paid when the voucher or package was bought.
 */
export function incomeByMonth(rows: DashTreatment[], now: Date, months: number): { month: string; income: number }[] {
  const [y, m] = monthOf(now.toISOString()).split('-').map(Number)
  const keys: string[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1))
    keys.push(`${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`)
  }
  const sums = new Map(keys.map((k) => [k, 0]))
  for (const t of counted(rows)) {
    if (t.price === null || t.payment_method === 'voucher' || t.payment_method === 'package') continue
    const key = monthOf(t.treatment_date)
    if (sums.has(key)) sums.set(key, (sums.get(key) ?? 0) + t.price)
  }
  return keys.map((month) => ({ month, income: sums.get(month) ?? 0 }))
}

/** Number of treatments this month per treatment type, biggest first. */
export function treatmentsByType(rows: DashTreatment[], now: Date): { typeId: string | null; count: number }[] {
  const thisMonth = monthOf(now.toISOString())
  const counts = new Map<string | null, number>()
  for (const t of counted(rows)) {
    if (monthOf(t.treatment_date) === thisMonth) counts.set(t.treatment_type_id, (counts.get(t.treatment_type_id) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([typeId, count]) => ({ typeId, count }))
    .sort((a, b) => b.count - a.count)
}
