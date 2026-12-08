const cache = new Map<string, Intl.DateTimeFormat>()

/**
 * An Intl.DateTimeFormat for these settings, created once and reused. Creating one takes far longer than
 * using it, and screens format hundreds of dates, which used up Cloudflare's processing time.
 */
export function dateFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale} ${JSON.stringify(options)}`
  let found = cache.get(key)
  if (!found) {
    found = new Intl.DateTimeFormat(locale, options)
    cache.set(key, found)
  }
  return found
}
