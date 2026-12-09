// Contact details shown on the public home page.

const PHONE = '972523493307'

export const phoneDisplay = '052-3493307'
export const telUrl = `tel:+${PHONE}`
export const whatsappUrl = `https://wa.me/${PHONE}`
export const giftWhatsappUrl = `${whatsappUrl}?text=${encodeURIComponent('היי, אני מעוניינת להזמין שובר מתנה')}`
export const wazeUrl = 'https://waze.com/ul/hsvbc50hnb'

// The address is stored backwards as character codes and put together only after a visitor taps
// the email button, so harvesting bots do not find it in the page or its scripts.
const NAME_CODES = [109, 111, 107, 116, 97, 110, 105, 114]

export function emailAddress(): string {
  const name = String.fromCharCode(...NAME_CODES.slice().reverse())
  return [name, ['gmail', 'com'].join('.')].join(String.fromCharCode(64))
}
