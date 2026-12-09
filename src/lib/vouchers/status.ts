import { dateFormatter } from '@/lib/dates/formatter'

export type VoucherStatus = 'new' | 'used' | 'cancelled' | 'duplicate'
export type EffectiveStatus = VoucherStatus | 'outdated'

export const statusLabels: Record<EffectiveStatus, string> = {
  new: 'זמין',
  used: 'נוצל',
  cancelled: 'בוטל',
  duplicate: 'כפול',
  outdated: 'פג תוקף',
}

/** Badge colours (Tailwind classes) per status, shared by the list, card and picker. */
export const statusColors: Record<EffectiveStatus, string> = {
  new: 'bg-green-100 text-green-800',
  used: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-red-100 text-red-700',
  duplicate: 'bg-purple-100 text-purple-700',
  outdated: 'bg-amber-100 text-amber-800',
}

/** Today's date (YYYY-MM-DD) in the clinic's time zone. */
export function jerusalemToday(now: Date): string {
  return dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' }).format(now)
}

/**
 * "Outdated" is never stored: a voucher that is still new but whose expiry date has passed
 * is shown as outdated. Every other status is shown as it is.
 */
export function effectiveStatus(status: VoucherStatus, expiry: string | null, now: Date): EffectiveStatus {
  if (status === 'new' && expiry && expiry < jerusalemToday(now)) return 'outdated'
  return status
}

/** An expiry date only matters while a voucher is waiting to be redeemed, or has just missed it. */
export function showsExpiry(status: EffectiveStatus): boolean {
  return status === 'new' || status === 'outdated'
}
