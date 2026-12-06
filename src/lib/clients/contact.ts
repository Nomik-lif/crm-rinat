/** Builds the call, WhatsApp and email links shown on the client card. All return null when there is nothing usable. */

/** `tel:` link: digits only, with a leading plus kept for international numbers. */
export function telHref(phone: string | null): string | null {
  const text = (phone ?? '').trim()
  const digits = text.replace(/\D/g, '')
  if (!digits) return null
  return `tel:${text.startsWith('+') ? '+' : ''}${digits}`
}

/**
 * WhatsApp link (wa.me needs the full international number without a plus).
 * Israeli mobiles (05X...) are converted to 972; landlines get no link because they cannot receive WhatsApp.
 */
export function whatsappHref(phone: string | null): string | null {
  const text = (phone ?? '').trim()
  const digits = text.replace(/\D/g, '')
  if (!digits) return null

  let international: string
  if (text.startsWith('+') || digits.startsWith('972')) {
    international = digits
  } else if (/^05\d{8}$/.test(digits)) {
    international = `972${digits.slice(1)}`
  } else {
    return null
  }

  // Israeli numbers must be mobiles (9725XXXXXXXX); other countries just need a plausible length
  if (international.startsWith('972')) {
    if (!/^9725\d{8}$/.test(international)) return null
  } else if (international.length < 8 || international.length > 15) {
    return null
  }
  return `https://wa.me/${international}`
}

/** `mailto:` link for an email address. */
export function mailHref(email: string | null): string | null {
  const text = (email ?? '').trim()
  return text ? `mailto:${text}` : null
}
