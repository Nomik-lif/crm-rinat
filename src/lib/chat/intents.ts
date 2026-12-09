// The fixed list of questions the chatbot can answer. The model only picks one of these (and a period);
// it never sees clinic data and never writes an answer.

export const INTENTS = {
  last_treatment: { about: 'date of one client\'s most recent treatment', example: 'מתי {לקוחה} הייתה אצלי בפעם האחרונה?' },
  previous_treatment: { about: 'the treatment before the one just mentioned', example: 'ומתי לפני זה?' },
  client_payments: { about: 'how much one client paid in the latest treatments', example: 'כמה {לקוחה} שילמה בטיפולים האחרונים?' },
  client_summary: { about: 'how many treatments one client had, and total paid, in a period', example: 'כמה טיפולים {לקוחה} עשתה השנה?' },
  client_phone: { about: 'phone number of a client', example: 'מה הטלפון של {לקוחה}?' },
  voucher_parties: { about: 'who bought/paid for or received a voucher', example: 'מי שילם על שובר {מספר}?' },
  voucher_redeemed: { about: 'whether a voucher was redeemed/used', example: '{לקוחה} מימשה את השובר שלה?' },
  vouchers_expiring: { about: 'vouchers that are about to expire or already expired', example: 'אילו שוברים פגים בקרוב?' },
  vouchers_active: { about: 'number and value of all open vouchers', example: 'כמה שוברים פעילים יש?' },
  birthdays: { about: 'clients with a birthday this week', example: 'למי יש יום הולדת השבוע?' },
  clients_lapsed: { about: 'clients who have not visited for months', example: 'מי לא הגיעה הרבה זמן?' },
  income: { about: 'clinic income in a period', example: 'כמה הכנסתי בחודש שעבר?' },
  treatments_count: { about: 'number of treatments in a period, by type', example: 'כמה טיפולים היו החודש?' },
  appointments: { about: 'anything about future appointments or the calendar', example: 'כמה לקוחות יש לי ביום רביעי?' },
  visit_frequency: { about: 'how often one client comes on average', example: 'מה התדירות הגעה ממוצעת של {לקוחה}?' },
  next_visit: { about: 'when one client is expected to come back, based on habit (not a booked appointment)', example: 'מתי {לקוחה} צפוייה לחזור שוב?' },
  client_since: { about: 'first visit of a client and number of visits since', example: 'ממתי {לקוחה} מגיעה אליי?' },
  client_usual_type: { about: 'which treatment type one client usually has', example: 'איזה טיפול {לקוחה} עושה בדרך כלל?' },
  clients_due: { about: 'which clients are due or overdue to come back', example: 'מי הייתה אמורה לחזור כבר?' },
  new_clients: { about: 'new clients in a period', example: 'כמה לקוחות חדשות היו החודש?' },
  top_clients: { about: 'most frequent clients in a period', example: 'מי הלקוחות הכי קבועות השנה?' },
  payment_methods: { about: 'money by payment method (cash, bit, credit, transfer...) in a period', example: 'כמה שולם בביט החודש?' },
  client_vouchers: { about: 'which vouchers are connected to one client', example: 'אילו שוברים קשורים ל{לקוחה}?' },
} as const

export type Intent = keyof typeof INTENTS

export type Period = 'this_week' | 'this_month' | 'last_month' | 'this_year' | 'last_year' | `month:${number}`

export type Message = { role: 'system' | 'user'; content: string }

/** The prompt. `masked` has client names and voucher numbers already replaced by placeholders. */
export function buildMessages(masked: string, today: string): Message[] {
  const types = Object.entries(INTENTS).map(([id, i]) => `- ${id}: ${i.about}. Example: ${i.example}`).join('\n')
  const system = `You classify questions that a clinic owner types in Hebrew about their own records.
Today is ${today}. {לקוחה} stands for a client's name and {מספר} for a voucher number.
Pick exactly one type:
${types}
- unknown: anything else, including requests to change or delete something, medical notes, and general chat.
Period: this_week, this_month, last_month, this_year, last_year, month:N (a named month, N is 1-12), or null when the question names no time.
Reply with JSON only: {"intent":"<type>","period":<"period" or null>}`
  return [{ role: 'system', content: system }, { role: 'user', content: masked }]
}

// The prompt also asks for a period (it was tested that way), but period.ts reads it from the words instead.

/** Reads the model's reply. Anything unexpected is "not understood" (null), never a guess. */
export function parseReply(text: string): Intent | null {
  const found = text.match(/\{[^{}]*"intent"[^{}]*\}/)
  if (!found) return null
  try {
    const { intent } = JSON.parse(found[0]) as { intent?: unknown }
    if (typeof intent !== 'string' || !Object.prototype.hasOwnProperty.call(INTENTS, intent)) return null
    return intent as Intent
  } catch {
    return null
  }
}
