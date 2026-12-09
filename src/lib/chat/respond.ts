import { forecastNextVisit, lapsedClients, overdueClients, voucherStats } from '../dashboard/insights'
import { birthdaysThisWeek, counted, expiringVouchers, isTestClient, type DashClient, type DashTreatment } from '../dashboard/summary'
import { paymentLabel, type PaymentMethod } from '../treatments/rules'
import { clientVouchers, type LinkedVoucher } from '../vouchers/client-list'
import { partyClientId } from '../vouchers/party'
import { effectiveStatus, jerusalemToday, statusLabels } from '../vouchers/status'
import { INTENTS, type Intent } from './intents'
import type { Mentions, Named } from './mask'
import { detectPeriod, periodRange } from './period'

// Turns an identified question into a short Hebrew answer. Pure: everything it may read is in `data`,
// which never holds treatment notes or medical details.

export type ChatClient = DashClient & Named
export type ChatTreatment = DashTreatment & { type_name: string | null }
export type ChatVoucher = LinkedVoucher
export type ChatData = { clients: ChatClient[]; treatments: ChatTreatment[]; vouchers: ChatVoucher[] }

/** What "her" or "this voucher" refers to. */
export type Focus = { type: 'client' | 'treatment' | 'voucher'; id: string }

export type Reply = {
  text: string
  lines: { text: string; href?: string }[]
  links: { label: string; href: string }[]
  suggestions: string[]
  /** "Which one did you mean?": picking one asks the same question again with that focus. */
  choices: { label: string; focus: Focus }[]
  focus: Focus | null
}

export type Request = {
  question: string
  intent: Intent | null
  focus: Focus | null
  mentions: Mentions<ChatClient>
  data: ChatData
  now: Date
}

const reply = (text: string, extra: Partial<Reply> = {}): Reply =>
  ({ text, lines: [], links: [], suggestions: [], choices: [], focus: null, ...extra })

const SHOWN = 8
/** Visits needed before the bot talks about a client's habits. */
const MIN_VISITS = 3
const PHONE_WORDS = /טלפון|מספר|נייד|פלאפון|פלפון|להתקשר|מתקשר/
const DAY = 86_400_000
const dmy = (iso: string) => iso.slice(0, 10).split('-').reverse().map(Number).join('/')
const dayOf = (iso: string) => jerusalemToday(new Date(iso))
const date = (iso: string) => dmy(dayOf(iso))
const money = (n: number) => `₪${n.toLocaleString('en-US')}`
const fullName = (c: { first_name: string; last_name: string }) => `${c.first_name} ${c.last_name}`.trim()
const clientHref = (id: string) => `/admin/clients/${id}`
const treatmentHref = (t: ChatTreatment) => `/admin/clients/${t.client_id}/treatments/${t.id}`
const voucherHref = (v: ChatVoucher) => `/admin/vouchers/${v.id}`
const plural = (n: number, one: string, many: string) => (n === 1 ? `${one} אחד` : `${n} ${many}`)
const paid = (t: ChatTreatment) => t.payment_method !== 'voucher' && t.payment_method !== 'package'
const total = (rows: ChatTreatment[]) => rows.filter(paid).reduce((sum, t) => sum + (t.price ?? 0), 0)
const treatmentLine = (t: ChatTreatment) =>
  [date(t.treatment_date), t.type_name ?? 'ללא סוג', t.price === null ? null : money(t.price), t.payment_method ? paymentLabel(t.payment_method) : null]
    .filter(Boolean).join(' · ')

const NOT_UNDERSTOOD = ['כמה הכנסתי החודש?', 'אילו שוברים פגים בקרוב?']
const NEEDS_CLIENT: Intent[] = [
  'last_treatment', 'client_payments', 'client_summary', 'client_phone', 'visit_frequency', 'next_visit',
  'client_since', 'client_usual_type', 'client_vouchers',
]
const METHOD_WORDS: [RegExp, PaymentMethod][] = [
  [/מזומן/, 'cash'], [/אשראי/, 'credit'], [/ביט/, 'bit'], [/פייבוקס|פיי בוקס/, 'paybox'], [/העברה|העברות/, 'transfer'],
]

/** A client's live treatments, newest first. */
const historyOf = (data: ChatData, clientId: string) =>
  data.treatments.filter((t) => t.client_id === clientId && !t.deleted_at).sort((a, b) => b.treatment_date.localeCompare(a.treatment_date))

type Resolved = { client: ChatClient | null; stop: Reply | null }

/** Who the question is about: the named client, else the one in focus. Never guesses between several. */
function resolveClient({ focus, mentions, data }: Request): Resolved {
  const live = (id: string | null | undefined) => data.clients.find((c) => c.id === id && !c.deleted_at) ?? null
  const focused =
    focus?.type === 'client' ? live(focus.id)
    : focus?.type === 'treatment' ? live(data.treatments.find((t) => t.id === focus.id)?.client_id)
    : null
  if (!mentions.mentions.length) return { client: focused, stop: null }
  const candidates = mentions.mentions[0].filter((c) => !c.deleted_at)
  if (!candidates.length) return { client: null, stop: reply('לא מצאתי לקוחה פעילה בשם הזה.', { suggestions: NOT_UNDERSTOOD }) }
  if (candidates.length === 1) return { client: candidates[0], stop: null }
  const picked = candidates.find((c) => c.id === focused?.id)
  if (picked) return { client: picked, stop: null }
  return {
    client: null,
    stop: reply('יש כמה לקוחות מתאימות. למי התכוונת?', {
      choices: candidates.slice(0, SHOWN).map((c) => ({ label: fullName(c), focus: { type: 'client', id: c.id } })),
    }),
  }
}

/** One line per voucher: number, receiver and where it stands. */
function voucherLine(v: ChatVoucher, now: Date, about?: { id: string; clients: ChatClient[] }) {
  const status = effectiveStatus(v.status, v.expiry_date, now)
  const detail = status === 'used' ? (v.used_at ? `נוצל ב-${date(v.used_at)}` : 'נוצל (תאריך לא ידוע)')
    : status === 'new' && v.expiry_date ? `טרם נוצל, בתוקף עד ${dmy(v.expiry_date)}`
    : statusLabels[status]
  // In a list about one client, say who is on the other side of each voucher
  let other: string | null = v.receiver_name ?? '—'
  if (about) {
    const isPayer = partyClientId(v.payer_name, v.payer_client_id, about.clients) === about.id
    const isReceiver = partyClientId(v.receiver_name, v.receiver_client_id, about.clients) === about.id
    other = isPayer && !isReceiver ? `עבור ${v.receiver_name ?? '—'}`
      : !isPayer && v.payer_name ? `מאת ${v.payer_name}`
      : null
  }
  return { text: [`שובר ${v.voucher_number}`, detail, other].filter(Boolean).join(' · '), href: voucherHref(v) }
}

function voucherAnswer(req: Request, intent: 'voucher_parties' | 'voucher_redeemed' | 'client_vouchers'): Reply {
  const { data, now, mentions, focus } = req
  const wanted = mentions.vouchers[0]
  const voucher = wanted
    ? data.vouchers.find((v) => v.voucher_number === wanted && !v.deleted_at)
    : focus?.type === 'voucher' && !mentions.mentions.length ? data.vouchers.find((v) => v.id === focus.id) : undefined
  if (wanted && !voucher) return reply(`לא מצאתי שובר ${wanted}.`, { suggestions: ['כמה שוברים פעילים יש?', 'אילו שוברים פגים בקרוב?'] })

  if (voucher && intent !== 'client_vouchers') {
    const base = { links: [{ label: 'לשובר', href: voucherHref(voucher) }], focus: { type: 'voucher' as const, id: voucher.id } }
    if (intent === 'voucher_redeemed') {
      const redeemer = data.clients.find((c) => c.id === voucher.redeemed_client_id)
      return reply(voucherLine(voucher, now).text, {
        ...base,
        lines: redeemer ? [{ text: `מומש על ידי ${fullName(redeemer)}`, href: clientHref(redeemer.id) }] : [],
        suggestions: [`מי שילם על שובר ${voucher.voucher_number}?`],
      })
    }
    const party = (role: string, name: string | null, clientId: string | null) => {
      const id = partyClientId(name, clientId, data.clients)
      return { text: `${role}: ${name ?? 'לא ידוע'}`, href: name && id ? clientHref(id) : undefined }
    }
    return reply(`שובר ${voucher.voucher_number}${voucher.amount === null ? '' : ` על סך ${money(voucher.amount)}`}`, {
      ...base,
      lines: [party('שילם/ה', voucher.payer_name, voucher.payer_client_id), party('מקבל/ת', voucher.receiver_name, voucher.receiver_client_id)],
      suggestions: [`שובר ${voucher.voucher_number} נוצל?`],
    })
  }

  const { client, stop } = resolveClient(req)
  if (stop) return stop
  if (!client) return reply('על איזה שובר או איזו לקוחה? אפשר לכתוב מספר שובר או שם.')
  const mine = clientVouchers(data.vouchers, client.id, data.clients)
  // A yes/no question ("is there a voucher?") gets a yes or a no first
  const asksIf = /(^|\s)(יש|האם)\s/.test(req.question)
  const found = `${mine.length === 1 ? 'שובר אחד קשור' : `${mine.length} שוברים קשורים`} ל${fullName(client)}:`
  const answer = mine.length ? `${asksIf ? 'כן, ' : ''}${found}` : `${asksIf ? 'לא, ' : ''}לא מצאתי שוברים של ${fullName(client)}.`
  return reply(answer, {
    lines: mine.slice(0, SHOWN).map((v) => voucherLine(v, now, { id: client.id, clients: data.clients })),
    links: [{ label: 'כרטיס הלקוחה', href: clientHref(client.id) }],
    suggestions: [`מתי ${fullName(client)} הייתה בפעם האחרונה?`],
    focus: { type: 'client', id: client.id },
  })
}

function clientAnswer(req: Request, intent: Intent, client: ChatClient): Reply {
  const { data, now } = req
  const name = fullName(client)
  const history = historyOf(data, client.id)
  const card = { label: 'כרטיס הלקוחה', href: clientHref(client.id) }
  const base = { links: [card], focus: { type: 'client' as const, id: client.id } }

  if (intent === 'client_phone') {
    const phones = [client.phone, client.phone2].filter(Boolean).join(', ')
    return reply(phones ? `הטלפון של ${name}: ${phones}` : `אין טלפון בכרטיס של ${name}.`,
      { ...base, suggestions: [`מתי ${name} הייתה בפעם האחרונה?`] })
  }
  if (!history.length) return reply(`אין טיפולים רשומים ל${name}.`, { ...base, suggestions: [`אילו שוברים קשורים ל${name}?`] })

  // Visit days, oldest first: two treatments on one day are one visit
  const days = Array.from(new Set(history.map((t) => dayOf(t.treatment_date)))).sort()

  switch (intent) {
    case 'last_treatment': {
      const [last] = history
      return reply(`הטיפול האחרון של ${name}: ${treatmentLine(last)}`, {
        links: [{ label: 'לטיפול', href: treatmentHref(last) }, card],
        suggestions: ['ומתי לפני זה?', `כמה ${name} שילמה בטיפולים האחרונים?`],
        focus: { type: 'treatment', id: last.id },
      })
    }
    case 'client_payments': {
      const recent = history.slice(0, 5)
      return reply(`${name} שילמה ${money(total(recent))} ${recent.length === 1 ? 'בטיפול האחרון' : `ב-${recent.length} הטיפולים האחרונים`}:`, {
        ...base,
        lines: recent.map((t) => ({ text: treatmentLine(t), href: treatmentHref(t) })),
        suggestions: [`כמה טיפולים ${name} עשתה השנה?`],
      })
    }
    case 'client_summary': {
      const period = detectPeriod(req.mentions.masked)
      const range = period ? periodRange(period, now) : null
      const rows = range ? history.filter((t) => dayOf(t.treatment_date) >= range.from && dayOf(t.treatment_date) <= range.to) : history
      return reply(`${name} ${range?.label ?? 'בסך הכל'}: ${plural(rows.length, 'טיפול', 'טיפולים')}, שולם ${money(total(rows))}.`, {
        ...base,
        lines: rows.slice(0, SHOWN).map((t) => ({ text: treatmentLine(t), href: treatmentHref(t) })),
        suggestions: [`מה התדירות הגעה ממוצעת של ${name}?`],
      })
    }
    case 'visit_frequency': {
      if (days.length < MIN_VISITS) return reply(`אין מספיק ביקורים כדי לחשב תדירות ל${name} (צריך לפחות ${MIN_VISITS}, יש ${days.length}).`, base)
      const average = Math.round((Date.parse(days[days.length - 1]) - Date.parse(days[0])) / DAY / (days.length - 1))
      return reply(`${name} מגיעה בממוצע כל ${average} ימים (${days.length} ביקורים מאז ${dmy(days[0])}).`,
        { ...base, suggestions: [`מתי ${name} צפוייה לחזור שוב?`] })
    }
    case 'next_visit': {
      const forecast = forecastNextVisit(days)
      if (!forecast) return reply(`אין מספיק היסטוריה כדי להעריך מתי ${name} תחזור (צריך לפחות 3 ביקורים).`, base)
      const late = Math.round((Date.parse(jerusalemToday(now)) - Date.parse(forecast.expected)) / DAY)
      return reply(
        `${name} צפוייה לחזור בסביבות ${dmy(forecast.expected)}${late > 0 ? `, כלומר לפני ${late} ימים` : ''}. ביקור אחרון: ${dmy(forecast.lastVisit)}.`,
        { ...base, suggestions: [`מה התדירות הגעה ממוצעת של ${name}?`] })
    }
    case 'client_since':
      return reply(`${name} מגיעה מאז ${dmy(days[0])}: ${plural(days.length, 'ביקור', 'ביקורים')}.`,
        { ...base, suggestions: [`איזה טיפול ${name} עושה בדרך כלל?`] })
    case 'client_usual_type': {
      const [top] = countBy(history, (t) => t.type_name ?? 'ללא סוג')
      return reply(`בדרך כלל ${name} עושה ${top[0]} (${top[1].length} מתוך ${history.length} טיפולים).`,
        { ...base, suggestions: [`כמה ${name} שילמה בטיפולים האחרונים?`] })
    }
    default:
      return reply('לא הבנתי את השאלה.', { suggestions: NOT_UNDERSTOOD })
  }
}

/** Groups rows by key, biggest group first. */
function countBy<T>(rows: T[], key: (row: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row])
  return Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length)
}

function previousTreatment(req: Request): Reply {
  const { data, focus, mentions } = req
  // "The one before that" steps back from the treatment last shown, unless another client was named
  const shown = !mentions.mentions.length && focus?.type === 'treatment' ? data.treatments.find((t) => t.id === focus.id) : undefined
  const { client, stop } = resolveClient(req)
  if (stop) return stop
  if (!client) return reply('על איזו לקוחה מדובר? אפשר לכתוב את השם.')
  const history = historyOf(data, client.id)
  const index = shown ? history.findIndex((t) => t.id === shown.id) + 1 : 1
  const found = history[index]
  const card = { label: 'כרטיס הלקוחה', href: clientHref(client.id) }
  if (!found) return reply(`אין טיפול מוקדם יותר של ${fullName(client)}.`, { links: [card], focus: { type: 'client', id: client.id } })
  return reply(`הטיפול שלפני כן של ${fullName(client)}: ${treatmentLine(found)}`, {
    links: [{ label: 'לטיפול', href: treatmentHref(found) }, card],
    suggestions: ['ומתי לפני זה?'],
    focus: { type: 'treatment', id: found.id },
  })
}

/** Questions about the whole clinic. Totals follow the Control Panel's rules, so the two always agree. */
function clinicAnswer(req: Request, intent: Intent): Reply {
  const { data, now, question, mentions } = req
  const range = periodRange(detectPeriod(mentions.masked) ?? (intent === 'top_clients' ? 'this_year' : 'this_month'), now)
  const inRange = () => (counted(data.treatments) as ChatTreatment[])
    .filter((t) => dayOf(t.treatment_date) >= range.from && dayOf(t.treatment_date) <= range.to)
  const clientLine = (c: { id: string; first_name: string; last_name: string }, detail: string) =>
    ({ text: `${fullName(c)} · ${detail}`, href: clientHref(c.id) })
  const list = (found: string, none: string, lines: Reply['lines'], suggestions: string[]) =>
    reply(lines.length ? found : none, { lines: lines.slice(0, SHOWN), suggestions })

  switch (intent) {
    case 'vouchers_expiring': {
      const { within30, expired } = expiringVouchers(data.vouchers, now)
      return reply(`${within30.length} שוברים פגים ב-30 הימים הקרובים, ${expired.length} כבר פג תוקפם ולא נוצלו.`, {
        lines: [...within30, ...expired.slice().reverse()].slice(0, SHOWN).map((v) => voucherLine(v as ChatVoucher, now)),
        suggestions: ['כמה שוברים פעילים יש?'],
      })
    }
    case 'vouchers_active': {
      const { activeCount, activeValue } = voucherStats(data.vouchers, now)
      return reply(`${plural(activeCount, 'שובר פעיל', 'שוברים פעילים')}, בשווי כולל של ${money(activeValue)}.`,
        { links: [{ label: 'לשוברים', href: '/admin/vouchers' }], suggestions: ['אילו שוברים פגים בקרוב?'] })
    }
    case 'birthdays': {
      const found = birthdaysThisWeek(data.clients, now)
      return list(`ימי הולדת ב-7 הימים הקרובים (${found.length}):`, 'אין ימי הולדת ב-7 הימים הקרובים.',
        found.map((c) => clientLine(c, c.birth_daymonth ?? '')), ['מי לא הגיעה הרבה זמן?'])
    }
    case 'clients_lapsed': {
      const found = lapsedClients(data.treatments, data.clients, now, MIN_VISITS)
      return list(`${found.length} לקוחות לא הגיעו בין 3 ל-6 חודשים:`, 'אין לקוחות שלא הגיעו בין 3 ל-6 חודשים.',
        found.map((r) => clientLine(r.client, `ביקור אחרון ${dmy(r.lastVisit)}`)), ['מי הייתה אמורה לחזור כבר?'])
    }
    case 'clients_due': {
      const found = overdueClients(data.treatments, data.clients, now)
      return list(`${found.length} לקוחות היו אמורות לחזור כבר:`, 'לפי ההרגלים שלהן, אין כרגע לקוחות שמועד החזרה שלהן עבר.',
        found.map((r) => clientLine(r.client, `צפוייה ${dmy(r.expected)}, לפני ${r.daysLate} ימים`)), ['מי לא הגיעה הרבה זמן?'])
    }
    case 'income': {
      const rows = inRange()
      return reply(`ההכנסה מטיפולים ${range.label}: ${money(total(rows))}.`, {
        lines: [{ text: 'טיפולים ששולמו בשובר או בחבילה לא נספרים.' }],
        suggestions: ['כמה שולם בביט החודש?', 'כמה טיפולים היו החודש?'],
      })
    }
    case 'treatments_count': {
      const rows = inRange()
      return reply(`${plural(rows.length, 'טיפול', 'טיפולים')} ${range.label}.`, {
        lines: countBy(rows, (t) => t.type_name ?? 'ללא סוג').map(([type, found]) => ({ text: `${type}: ${found.length}` })),
        links: [{ label: 'לטיפולים', href: '/admin/treatments' }],
        suggestions: ['כמה הכנסתי החודש?'],
      })
    }
    case 'payment_methods': {
      const rows = inRange()
      const asked = METHOD_WORDS.find(([word]) => word.test(question))?.[1]
      if (asked) {
        const found = rows.filter((t) => t.payment_method === asked)
        return reply(`ב${paymentLabel(asked)} ${range.label}: ${money(total(found))} (${plural(found.length, 'טיפול', 'טיפולים')}).`,
          { suggestions: ['כמה הכנסתי החודש?'] })
      }
      const groups = countBy(rows, (t) => t.payment_method ?? '')
      return list(`תשלומים ${range.label}:`, `אין טיפולים ${range.label}.`, groups.map(([method, found]) => ({
        text: `${method ? paymentLabel(method) : 'לא ידוע'}: ${plural(found.length, 'טיפול', 'טיפולים')}${total(found) ? `, ${money(total(found))}` : ''}`,
      })), ['כמה הכנסתי החודש?'])
    }
    case 'new_clients': {
      // Imported clients are old clients entered late, not new ones
      const found = data.clients.filter((c) => !c.deleted_at && !isTestClient(c) && !c.import_source &&
        dayOf(c.created_at) >= range.from && dayOf(c.created_at) <= range.to)
      return list(`לקוחות חדשות ${range.label}: ${found.length}`, `אין לקוחות חדשות ${range.label}.`,
        found.map((c) => clientLine(c, `נוספה ${date(c.created_at)}`)), ['כמה טיפולים היו החודש?'])
    }
    case 'top_clients': {
      const live = new Map(data.clients.filter((c) => !c.deleted_at).map((c) => [c.id, c]))
      const top = countBy(inRange().filter((t) => live.has(t.client_id)), (t) => t.client_id).slice(0, 5)
      return list(`הלקוחות הכי קבועות ${range.label}:`, `אין טיפולים ${range.label}.`,
        top.map(([id, found]) => clientLine(live.get(id) as ChatClient, plural(found.length, 'טיפול', 'טיפולים'))),
        ['מי לא הגיעה הרבה זמן?'])
    }
    default:
      return reply('לא הבנתי את השאלה.', { suggestions: NOT_UNDERSTOOD })
  }
}

/** Safety net for a wrong pick by the model: the answer must match words the question actually uses. */
function checked({ intent, question, focus, mentions }: Request): Intent | null {
  // The model does not know whose card we are on, so "is there a voucher?" is settled here
  const someone = mentions.mentions.length > 0 || focus?.type === 'client' || focus?.type === 'treatment'
  const oneVoucher = /שובר(?!ים)/.test(question) && !mentions.vouchers.length
  if (someone && oneVoucher && (intent === 'vouchers_active' || (intent === null && /(^|\s)(יש|האם)\s/.test(question)))) return 'client_vouchers'
  if (intent && /שובר/.test(question) && (NEEDS_CLIENT.includes(intent) || intent === 'previous_treatment')) return 'client_vouchers'
  if (intent === 'client_phone' && !PHONE_WORDS.test(question)) return null
  return intent
}

export function respond(req: Request): Reply {
  const intent = checked(req)
  if (!intent || !(intent in INTENTS)) {
    return reply('לא הבנתי את השאלה. אפשר לנסח אחרת, או לשאול על לקוחה, טיפולים, שוברים או הכנסות.', { suggestions: NOT_UNDERSTOOD })
  }
  if (intent === 'appointments') {
    return reply('ניהול תורים עדיין לא קיים במערכת, כך שאין לי מידע על תורים.', { suggestions: ['מי הייתה אמורה לחזור כבר?'] })
  }
  if (intent === 'previous_treatment') return previousTreatment(req)
  if (intent === 'voucher_parties' || intent === 'voucher_redeemed' || intent === 'client_vouchers') return voucherAnswer(req, intent)
  if (NEEDS_CLIENT.includes(intent)) {
    const { client, stop } = resolveClient(req)
    if (stop) return stop
    return client ? clientAnswer(req, intent, client) : reply('על איזו לקוחה מדובר? אפשר לכתוב את השם.')
  }
  return clinicAnswer(req, intent)
}
