/** A treatment type as the voucher form needs it. */
export type VoucherTypeOption = { name: string; default_price: number | null }

/**
 * The default price to fill in when the typed voucher type is exactly a known treatment type
 * (same rule as the treatment form: choosing a type fills its price). Free text that matches
 * nothing, or a type without a price, returns null and leaves the amount alone.
 */
export function defaultAmountForType(types: VoucherTypeOption[], typed: string): string | null {
  const name = typed.trim()
  if (!name) return null
  const match = types.find((t) => t.name === name)
  return match && match.default_price !== null ? String(match.default_price) : null
}
