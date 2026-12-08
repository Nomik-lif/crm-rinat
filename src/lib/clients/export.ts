import type { XlsxCell, XlsxColumn } from '../export/xlsx'
import type { Database } from '../../types/database'
import { dateFormatter } from '@/lib/dates/formatter'

/** The client fields the export file carries. */
export type ExportClient = Pick<
  Database['public']['Tables']['clients']['Row'],
  | 'client_number' | 'legacy_ref' | 'first_name' | 'last_name' | 'gender' | 'phone' | 'phone2' | 'email' | 'birth_daymonth'
  | 'birth_year' | 'address' | 'notes' | 'special_price' | 'referral_source' | 'allow_marketing'
  | 'created_at' | 'import_source' | 'alternative_names'
>

// Columns follow docs/import/clients-import-template.xlsx (without its retired active column), client number first:
// it is what a later re-import will match rows by.
export const exportColumns: XlsxColumn[] = [
  { header: 'מספר לקוחה', width: 12 },
  { header: 'מזהה בקובץ הישן', width: 18 },
  { header: 'שם פרטי', width: 16 },
  { header: 'שם משפחה', width: 18 },
  { header: 'מגדר', width: 10 },
  { header: 'טלפון', width: 16 },
  { header: 'טלפון נוסף', width: 16 },
  { header: 'דוא״ל', width: 28 },
  { header: 'יום הולדת (יום/חודש)', width: 18 },
  { header: 'שנת לידה', width: 11 },
  { header: 'כתובת', width: 24 },
  { header: 'הערות', width: 40 },
  { header: 'מחיר אישי (₪)', width: 14 },
  { header: 'מקור הפנייה', width: 18 },
  { header: 'אישור דיוור שיווקי?', width: 18 },
  { header: 'תאריך הצטרפות', width: 16 },
  { header: 'שמות נוספים', width: 22 },
]

const yesNo = (value: boolean) => (value ? 'כן' : 'לא')
const date = (iso: string) =>
  dateFormatter('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso))

export function exportRow(c: ExportClient): XlsxCell[] {
  return [
    c.client_number,
    c.legacy_ref,
    c.first_name,
    c.last_name,
    c.gender === 'male' ? 'זכר' : 'נקבה',
    c.phone,
    c.phone2,
    c.email,
    c.birth_daymonth,
    c.birth_year === null ? null : String(c.birth_year),
    c.address,
    c.notes,
    c.special_price === null ? null : String(c.special_price),
    c.referral_source,
    yesNo(c.allow_marketing),
    c.import_source ? null : date(c.created_at),
    c.alternative_names.join(', ') || null,
  ]
}
