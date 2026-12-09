/**
 * Expiry suggested on a new voucher: the last day of the current month, one year ahead.
 * `today` is YYYY-MM-DD in the clinic's time zone.
 */
export function defaultExpiry(today: string): string {
  const [year, month] = today.split('-').map(Number)
  // Day 0 of the following month is the last day of this one
  return new Date(Date.UTC(year + 1, month, 0)).toISOString().slice(0, 10)
}
