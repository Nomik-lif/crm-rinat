import { jerusalemToday, type VoucherStatus } from './status'
import { dateFormatter } from '@/lib/dates/formatter'

type Patch = {
  status: VoucherStatus
  used_at: string | null
  treatment_id?: null
  redeemed_client_id?: null
  duplicate_of?: null
}

/**
 * What the form's status and redemption date change on the voucher itself (they are not part of a version).
 * Null when nothing changes. Leaving "used" also clears the redeemer and the treatment link, so the voucher
 * can be redeemed again; who did it is kept by the audit log.
 */
export function statusChange(
  current: { status: VoucherStatus; used_at: string | null },
  wanted: { status: VoucherStatus; used_on: string | null },
): { patch: Patch; unlinkTreatment: boolean } | null {
  const currentDay = current.used_at ? jerusalemToday(new Date(current.used_at)) : null
  const sameDay = currentDay === wanted.used_on
  if (current.status === wanted.status && (wanted.status !== 'used' || sameDay)) return null

  // An unchanged day keeps the time recorded when the treatment redeemed it; a typed day is stored at noon
  const used_at = wanted.status !== 'used' || !wanted.used_on ? null : sameDay ? current.used_at : `${wanted.used_on}T12:00:00Z`
  const leavingUsed = current.status === 'used' && wanted.status !== 'used'
  return {
    patch: {
      status: wanted.status,
      used_at,
      ...(leavingUsed ? { treatment_id: null, redeemed_client_id: null } : {}),
      ...(current.status === 'duplicate' && wanted.status !== 'duplicate' ? { duplicate_of: null } : {}),
    },
    unlinkTreatment: leavingUsed,
  }
}

const shortDay = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(iso))

/** The redemption day as shown in lists; imported used vouchers often have none. */
export function redeemedText(usedAt: string | null): string {
  return `מומש בתאריך: ${usedAt ? shortDay(usedAt) : '(חסר)'}`
}

/** The voucher card's link to the treatment that redeemed it. */
export function treatmentLinkText(treatmentDate: string | null): string {
  return treatmentDate ? `לטיפול מתאריך ${shortDay(treatmentDate)}` : 'לטיפול'
}
