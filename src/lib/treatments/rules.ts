import { fromLocalInput } from './time'

export const paymentLabels = {
  cash: 'מזומן', credit: 'אשראי', bit: 'ביט', paybox: 'פייבוקס',
  transfer: 'העברה', voucher: 'שובר', package: 'חבילה', pending: 'טרם שולם',
} as const

export type PaymentMethod = keyof typeof paymentLabels

export const isPaymentMethod = (value: string): value is PaymentMethod =>
  Object.prototype.hasOwnProperty.call(paymentLabels, value)

export const paymentLabel = (value: string | null) =>
  value && isPaymentMethod(value) ? paymentLabels[value] : '—'

export type TypeOption = {
  id: string
  name: string
  default_price: number | null
  duration_minutes: number | null
  is_active: boolean
}

/** The usual price to compare against: the client's personal price wins over the type's. */
export const referencePrice = (special: number | null, type: TypeOption | undefined) =>
  special ?? type?.default_price ?? null

/** Values filled in when a type is chosen; they replace whatever was typed. */
export const prefill = (special: number | null, type: TypeOption) => ({
  price: referencePrice(special, type)?.toString() ?? '',
  duration_minutes: type.duration_minutes?.toString() ?? '',
})

// Warnings inform only; none of them blocks saving.

export function priceWarning(price: string, reference: number | null): string | null {
  if (!reference || !price.trim()) return null
  return Math.abs(Number(price) - reference) * 100 > reference * 15
    ? `המחיר שונה ביותר מ-15% מהמחיר הרגיל (₪${reference})`
    : null
}

export function dateWarning(local: string, now: Date): string | null {
  const date = fromLocalInput(local)
  if (!date) return null
  return Math.abs(date.getTime() - now.getTime()) > 24 * 3_600_000
    ? 'התאריך רחוק ביותר מ-24 שעות מעכשיו'
    : null
}

export const voucherNote = (method: string) =>
  method === 'voucher' ? 'עדיין אי אפשר לקשר שובר מסוים' : null

/** Why a new treatment may not be added for this client, or null when it may. */
export function addBlockReason(client: { is_active: boolean; deleted_at: string | null }): string | null {
  if (client.deleted_at) return 'הלקוחה בארכיון'
  return client.is_active ? null : 'לקוחה לא פעילה'
}
