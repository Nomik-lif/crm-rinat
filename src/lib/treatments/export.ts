import type { XlsxCell, XlsxColumn } from '../export/xlsx'
import { paymentLabel } from './rules'
import { dateFormatter } from '@/lib/dates/formatter'

/** The treatment fields the export file carries. */
export type ExportTreatment = {
  client_number: number | null
  first_name: string
  last_name: string
  phone: string | null
  treatment_date: string
  type_name: string | null
  duration_minutes: number | null
  price: number | null
  payment_method: string | null
  payer_name: string | null
  voucher_number: string | null
  notes: string | null
  deleted_at: string | null
}

export const treatmentColumns: XlsxColumn[] = [
  { header: 'מספר לקוחה', width: 12 },
  { header: 'שם פרטי', width: 16 },
  { header: 'שם משפחה', width: 18 },
  { header: 'טלפון', width: 16 },
  { header: 'תאריך', width: 12 },
  { header: 'שעה', width: 8 },
  { header: 'סוג טיפול', width: 20 },
  { header: 'אורך (דקות)', width: 12 },
  { header: 'מחיר (₪)', width: 10 },
  { header: 'אמצעי תשלום', width: 14 },
  { header: 'שילם/ה מישהו אחר', width: 20 },
  { header: 'מספר שובר', width: 12 },
  { header: 'סיכום והערות', width: 50 },
]

const format = (options: Intl.DateTimeFormatOptions) => dateFormatter('en-GB', { timeZone: 'Asia/Jerusalem', ...options })
const date = format({ day: '2-digit', month: '2-digit', year: 'numeric' })
const time = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** One row per treatment that is not archived. */
export function treatmentRows(all: ExportTreatment[]): XlsxCell[][] {
  return all
    .filter((t) => !t.deleted_at)
    .map((t) => {
      const at = new Date(t.treatment_date)
      return [
        t.client_number, t.first_name, t.last_name, t.phone, date.format(at), time.format(at), t.type_name,
        t.duration_minutes, t.price, t.payment_method ? paymentLabel(t.payment_method) : null, t.payer_name,
        t.voucher_number, t.notes,
      ]
    })
}
