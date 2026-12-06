export type VoucherStatus = 'new' | 'used' | 'cancelled' | 'duplicate'
export type EffectiveStatus = VoucherStatus | 'outdated'

export const statusLabels: Record<EffectiveStatus, string> = {
  new: 'חדש',
  used: 'נוצל',
  cancelled: 'בוטל',
  duplicate: 'כפול',
  outdated: 'פג תוקף',
}

/** Today's date (YYYY-MM-DD) in the clinic's time zone. */
function jerusalemToday(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(now)
}

/**
 * "Outdated" is never stored: a voucher that is still new but whose expiry date has passed
 * is shown as outdated. Every other status is shown as it is.
 */
export function effectiveStatus(status: VoucherStatus, expiry: string | null, now: Date): EffectiveStatus {
  if (status === 'new' && expiry && expiry < jerusalemToday(now)) return 'outdated'
  return status
}
