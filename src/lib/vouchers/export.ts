import type { XlsxCell, XlsxColumn } from '../export/xlsx'
import { effectiveStatus, statusLabels, type VoucherStatus } from './status'
import { dateFormatter } from '@/lib/dates/formatter'

/** The voucher fields the export file carries: the voucher and its latest version. */
export type VoucherExport = {
  voucher_number: string
  status: VoucherStatus
  date_ordered: string | null
  expiry_date: string | null
  used_at: string | null
  receiver_name: string | null
  payer_name: string | null
  voucher_type: string | null
  amount: number | null
  content: string | null
  notes: string | null
  pdf_url: string | null
  jpg_url: string | null
  deleted_at: string | null
}

export const voucherColumns: XlsxColumn[] = [
  { header: 'מספר שובר', width: 12 },
  { header: 'סטטוס', width: 12 },
  { header: 'תאריך הזמנה', width: 14 },
  { header: 'תוקף עד', width: 12 },
  { header: 'תאריך מימוש', width: 14 },
  { header: 'למי (מקבל/ת)', width: 20 },
  { header: 'ממי (משלם/ת)', width: 20 },
  { header: 'סוג שובר', width: 18 },
  { header: 'סכום (₪)', width: 10 },
  { header: 'תוכן השובר', width: 40 },
  { header: 'הערות', width: 40 },
  { header: 'PDF', width: 30 },
  { header: 'תמונה (JPG)', width: 30 },
]

const date = (iso: string | null) =>
  iso
    ? dateFormatter('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' })
        .format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso))
    : null

/** One row per voucher that is not archived, expired ones included. */
export function voucherRows(all: VoucherExport[], now: Date): XlsxCell[][] {
  return all
    .filter((v) => !v.deleted_at)
    .map((v) => [
      v.voucher_number, statusLabels[effectiveStatus(v.status, v.expiry_date, now)], date(v.date_ordered),
      date(v.expiry_date), date(v.used_at), v.receiver_name, v.payer_name, v.voucher_type, v.amount, v.content,
      v.notes, v.pdf_url, v.jpg_url,
    ])
}
