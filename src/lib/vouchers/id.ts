/**
 * Turns the many ways a voucher ID gets typed (n101, N 300, " n.300 ") into the one canonical
 * spelling "N.<digits>". Anything else is returned trimmed so the caller can warn about it.
 */
export function normalizeVoucherNumber(input: string): string {
  const match = /^[nN]\s*\.?\s*(\d+)$/.exec(input.trim())
  return match ? `N.${match[1]}` : input.trim()
}

/** True for the canonical form only, e.g. "N.401". */
export function isCanonicalVoucherNumber(value: string): boolean {
  return /^N\.\d+$/.test(value)
}
