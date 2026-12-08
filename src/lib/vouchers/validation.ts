import { normalizeVoucherNumber } from './id'
import type { VoucherStatus } from './status'

export type VoucherFormValues = {
  voucher_number: string
  date_ordered: string
  receiver_name: string
  receiver_client_id: string
  payer_name: string
  payer_client_id: string
  voucher_type: string
  treatment_type_id: string
  amount: string
  expiry_date: string
  content: string
  notes: string
  pdf_url: string
  jpg_url: string
  status: string // '' means new
  used_on: string // redemption day, YYYY-MM-DD
}

export const emptyVoucherForm: VoucherFormValues = {
  voucher_number: '', date_ordered: '', receiver_name: '', receiver_client_id: '', payer_name: '',
  payer_client_id: '', voucher_type: '', treatment_type_id: '', amount: '', expiry_date: '',
  content: '', notes: '', pdf_url: '', jpg_url: '', status: '', used_on: '',
}

export type VoucherData = {
  voucher_number: string // '' means "assign the next number"
  date_ordered: string | null
  receiver_name: string | null
  receiver_client_id: string | null
  payer_name: string | null
  payer_client_id: string | null
  voucher_type: string | null
  treatment_type_id: string | null
  amount: number | null
  expiry_date: string | null
  content: string | null
  notes: string | null
  pdf_url: string | null
  jpg_url: string | null
  status: VoucherStatus
  used_on: string | null
}

type Errors = Partial<Record<keyof VoucherFormValues, string>>
export type ParsedVoucher = { ok: true; data: VoucherData } | { ok: false; errors: Errors }

const text = (value: string) => value.trim() || null

/** True only for a real calendar date written YYYY-MM-DD. */
function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

/**
 * Turns raw form strings into database values. Only impossible values are errors (an amount that is
 * not a number, a date that does not exist); everything merely missing is a warning shown by the form.
 */
export function parseVoucherForm(v: VoucherFormValues): ParsedVoucher {
  const errors: Errors = {}
  const amount = v.amount.trim()
  const ordered = v.date_ordered.trim()
  const expiry = v.expiry_date.trim()

  if (amount && !/^\d{1,7}(\.\d{1,2})?$/.test(amount)) errors.amount = 'סכום בשקלים, מספר בלבד'
  if (ordered && !isRealDate(ordered)) errors.date_ordered = 'תאריך לא תקין'
  if (expiry && !isRealDate(expiry)) errors.expiry_date = 'תאריך לא תקין'
  const status = v.status || 'new'
  const usedOn = v.used_on.trim()
  if (!['new', 'used', 'cancelled', 'duplicate'].includes(status)) errors.status = 'סטטוס לא מוכר'
  if (usedOn && !isRealDate(usedOn)) errors.used_on = 'תאריך לא תקין'
  else if (usedOn && status !== 'used') errors.used_on = 'תאריך מימוש מתאים רק לשובר שנוצל'
  if (Object.keys(errors).length) return { ok: false, errors }

  return {
    ok: true,
    data: {
      voucher_number: normalizeVoucherNumber(v.voucher_number),
      date_ordered: ordered || null,
      receiver_name: text(v.receiver_name),
      receiver_client_id: text(v.receiver_client_id),
      payer_name: text(v.payer_name),
      payer_client_id: text(v.payer_client_id),
      voucher_type: text(v.voucher_type),
      treatment_type_id: text(v.treatment_type_id),
      amount: amount ? Number(amount) : null,
      expiry_date: expiry || null,
      content: text(v.content),
      notes: text(v.notes),
      pdf_url: text(v.pdf_url),
      jpg_url: text(v.jpg_url),
      status: status as VoucherStatus,
      used_on: usedOn || null,
    },
  }
}
