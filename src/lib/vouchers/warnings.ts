import { isCanonicalVoucherNumber, normalizeVoucherNumber } from './id'

export type VoucherDraft = {
  voucher_number: string
  date_ordered: string
  receiver_name: string
  amount: string
  expiry_date: string
  pdf_url: string
  jpg_url: string
}

/** True for an absolute http or https address; also used to decide whether a stored link is shown as a link. */
export const isHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const linkWarning = (value: string): string | null => {
  if (!value.trim()) return 'חסר קישור'
  return isHttpUrl(value.trim()) ? null : 'הקישור אינו כתובת תקינה (צריך להתחיל ב-https://)'
}

/**
 * Soft checks for the voucher form: each field gets a Hebrew message or null.
 * Warnings never block saving, and this function never throws, whatever was typed.
 */
export function voucherWarnings(d: VoucherDraft): Record<keyof VoucherDraft, string | null> {
  const number = normalizeVoucherNumber(d.voucher_number)
  let expiry: string | null = null
  if (!d.expiry_date.trim()) expiry = 'חסר תאריך תוקף'
  else if (d.date_ordered && d.expiry_date < d.date_ordered) expiry = 'התוקף מוקדם מתאריך ההזמנה'

  return {
    voucher_number: !number
      ? 'חסר מספר שובר'
      : isCanonicalVoucherNumber(number) ? null : 'המספר אינו בפורמט N.123',
    date_ordered: null,
    receiver_name: d.receiver_name.trim() ? null : 'חסר שם מקבל/ת השובר',
    amount: d.amount.trim() ? null : 'חסר סכום',
    expiry_date: expiry,
    pdf_url: linkWarning(d.pdf_url),
    jpg_url: linkWarning(d.jpg_url),
  }
}
