// Planning for the one-off import of a receipt log into treatments. Pure: it decides, the script writes.
// A name or voucher that is not clearly one client is reported and skipped, never guessed.
import { fromLocalInput } from './time'

export type ReceiptRow = {
  row: number
  receipt: string
  /** d/m/yyyy */
  date: string
  payer: string
  amount: number
  kind: string
  qty: number
  note: string
  voucher: string
}

export type ImportClient = { id: string; name: string; legacy_ref: string | null }

export type RowDecision = {
  /** Reason for leaving the row out */
  skip?: string
  /** Who was treated, when that is not the payer column */
  client?: string
  /** Who paid, when that is not the payer column */
  payer?: string
  /** d/m/yyyy, when the treatment was not on the receipt date */
  date?: string
  price?: number | null
  /** A voucher row that also paid for a treatment */
  treatment?: boolean
  note?: string
}

export type Decisions = {
  /** Spelling in the log -> client name */
  aliases?: Record<string, string>
  /** Keyed by sheet row number */
  rows?: Record<string, RowDecision>
  /** Voucher number -> client name */
  redemptions?: Record<string, string>
}

export type TypeKey = 'massage' | 'shiatsu' | 'general'

export type PlannedTreatment = {
  legacy_ref: string
  client_id: string
  client_name: string
  treatment_date: string
  price: number | null
  payment_method: 'voucher' | null
  type: TypeKey
  payer_client_id: string | null
  payer_name: string | null
  voucher_id: string | null
  notes: string
}

export type Skipped = { row: number | null; who: string; reason: string }

export type UsedVoucher = { id: string; number: string; used_on: string; amount: number | null }

const VOUCHER_KIND = 'שובר'
const TYPES: Record<string, TypeKey> = { 'עיסוי': 'massage', 'שיאצו': 'shiatsu' }

/** Only the day is known, so the treatment is set at noon Israel time. */
function noon(isoDay: string): string {
  const date = fromLocalInput(`${isoDay}T12:00`)
  if (!date) throw new Error(`Bad date: ${isoDay}`)
  return date.toISOString()
}

function isoDay(dmy: string): string {
  const [d, m, y] = dmy.split('/')
  return `${y}-${(m ?? '').padStart(2, '0')}-${(d ?? '').padStart(2, '0')}`
}

/** The one client with this name, or null when there is none or more than one. */
function findClient(clients: ImportClient[], name: string): ImportClient | null {
  const found = clients.filter((c) => c.name === name || c.legacy_ref === name)
  return found.length === 1 ? found[0] : null
}

export function planReceipts(rows: ReceiptRow[], clients: ImportClient[], decisions: Decisions) {
  const unknown = Object.keys(decisions.rows ?? {}).filter((key) => !rows.some((r) => String(r.row) === key))
  if (unknown.length) throw new Error(`Decisions for rows that are not in the file: ${unknown.join(', ')}`)

  const treatments: PlannedTreatment[] = []
  const skipped: Skipped[] = []
  let voucherSales = 0
  const spelled = (name: string) => decisions.aliases?.[name] ?? name

  rows.forEach((r) => {
    const decision = decisions.rows?.[String(r.row)] ?? {}
    const isVoucher = r.kind === VOUCHER_KIND
    if (decision.skip) {
      skipped.push({ row: r.row, who: r.payer, reason: decision.skip })
      return
    }
    // A voucher sale is money received, not a visit
    if (isVoucher && !decision.treatment) {
      voucherSales++
      return
    }
    const name = decision.client ?? spelled(r.payer)
    const client = findClient(clients, name)
    if (!client) {
      skipped.push({ row: r.row, who: name, reason: 'no single client with this name' })
      return
    }
    const payerName = decision.payer ?? (decision.client ? spelled(r.payer) : null)
    const payer = payerName ? findClient(clients, payerName) : null
    const paidByOther = payerName !== null && payer?.id !== client.id

    treatments.push({
      legacy_ref: `receipt:${r.receipt}`,
      client_id: client.id,
      client_name: client.name,
      treatment_date: noon(isoDay(decision.date ?? r.date)),
      price: decision.price === undefined ? r.amount : decision.price,
      payment_method: null,
      type: TYPES[r.kind] ?? 'general',
      payer_client_id: paidByOther ? payer?.id ?? null : null,
      payer_name: paidByOther ? payerName : null,
      voucher_id: null,
      notes: [
        `קבלה ${r.receipt}`,
        r.note,
        !isVoucher && r.qty > 1 ? `תשלום אחד עבור ${r.qty} טיפולים` : '',
        decision.note ?? '',
      ].filter(Boolean).join(' · '),
    })
  })

  return { treatments, skipped, voucherSales }
}

/** Visits paid by a voucher: they are not in the receipt log, only on the voucher. */
export function planRedemptions(vouchers: UsedVoucher[], clients: ImportClient[], decisions: Decisions) {
  const treatments: PlannedTreatment[] = []
  const skipped: Skipped[] = []

  vouchers.forEach((v) => {
    const name = decisions.redemptions?.[v.number]
    const client = name ? findClient(clients, name) : null
    if (!client) {
      skipped.push({ row: null, who: v.number, reason: 'client not decided' })
      return
    }
    treatments.push({
      legacy_ref: `voucher:${v.number}`,
      client_id: client.id,
      client_name: client.name,
      treatment_date: noon(v.used_on),
      price: v.amount,
      payment_method: 'voucher',
      type: 'general',
      payer_client_id: null,
      payer_name: null,
      voucher_id: v.id,
      notes: `מימוש שובר ${v.number}`,
    })
  })

  return { treatments, skipped }
}
