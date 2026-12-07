import { isPaymentMethod, type PaymentMethod } from './rules'
import { fromLocalInput } from './time'

export type TreatmentFormValues = {
  treatment_type_id: string
  date: string
  duration_minutes: string
  price: string
  payment_method: string
  payer_name: string
  notes: string
  /** The voucher chosen to pay for this treatment ('' for none). Not saved with the treatment: the voucher is claimed after it. */
  voucher_id: string
}

export type TreatmentData = {
  treatment_type_id: string
  treatment_date: string
  duration_minutes: number | null
  /** Null only on imported treatments, whose source did not record it */
  price: number | null
  payment_method: PaymentMethod | null
  payer_name: string | null
  notes: string | null
}

export type TypeFormValues = {
  name: string
  default_price: string
  duration_minutes: string
  is_active: boolean
}

type Errors<T> = Partial<Record<keyof T, string>>
type Parsed<T, V> = { ok: true; data: T } | { ok: false; errors: Errors<V> }

const text = (value: string) => value.trim() || null
const PRICE = /^\d{1,7}$/
const PRICE_ERROR = 'מחיר בשקלים שלמים בלבד'
const DURATION_ERROR = 'אורך בדקות, בין 1 ל-600'

/** Empty is allowed (null); undefined means the value is not a valid length. */
function parseDuration(value: string): number | null | undefined {
  const v = value.trim()
  if (!v) return null
  const n = Number(v)
  return /^\d+$/.test(v) && n >= 1 && n <= 600 ? n : undefined
}

/**
 * Turns raw form strings into database values, with Hebrew messages for what must be fixed.
 * An imported treatment may keep an unknown price or payment method: they are never made up.
 */
export function parseTreatmentForm(v: TreatmentFormValues, { imported = false } = {}): Parsed<TreatmentData, TreatmentFormValues> {
  const errors: Errors<TreatmentFormValues> = {}
  const date = fromLocalInput(v.date)
  const duration = parseDuration(v.duration_minutes)
  const price = v.price.trim()
  const method = v.payment_method

  if (!v.treatment_type_id) errors.treatment_type_id = 'נא לבחור סוג טיפול'
  if (!date) errors.date = 'נא להזין תאריך ושעה תקינים'
  if (duration === undefined) errors.duration_minutes = DURATION_ERROR
  if (!PRICE.test(price) && !(imported && !price)) errors.price = price ? PRICE_ERROR : 'נא למלא מחיר (אפשר 0)'
  if (!isPaymentMethod(method) && !(imported && !method)) errors.payment_method = 'נא לבחור אמצעי תשלום'

  if (Object.keys(errors).length || !date || duration === undefined) {
    return { ok: false, errors }
  }
  return {
    ok: true,
    data: {
      treatment_type_id: v.treatment_type_id,
      treatment_date: date.toISOString(),
      duration_minutes: duration,
      price: price ? Number(price) : null,
      payment_method: isPaymentMethod(method) ? method : null,
      payer_name: text(v.payer_name),
      notes: text(v.notes),
    },
  }
}

/** A locked treatment keeps its money fields: they are left out of the update altogether. */
export function toUpdate(data: TreatmentData, locked: boolean): Partial<TreatmentData> {
  if (!locked) return data
  const { price, payment_method, ...rest } = data
  return rest
}

export function parseTypeForm(v: TypeFormValues): Parsed<
  { name: string; default_price: number | null; duration_minutes: number | null; is_active: boolean },
  TypeFormValues
> {
  const errors: Errors<TypeFormValues> = {}
  const name = v.name.trim()
  const price = v.default_price.trim()
  const duration = parseDuration(v.duration_minutes)

  if (!name) errors.name = 'נא למלא שם'
  if (price && !PRICE.test(price)) errors.default_price = PRICE_ERROR
  if (duration === undefined) errors.duration_minutes = DURATION_ERROR

  if (Object.keys(errors).length || duration === undefined) return { ok: false, errors }
  return {
    ok: true,
    data: { name, default_price: price ? Number(price) : null, duration_minutes: duration, is_active: v.is_active },
  }
}
