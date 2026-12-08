import { describe, expect, it } from 'vitest'
import { INTENTS, type Intent } from './intents'
import { mask } from './mask'
import { respond, type ChatData, type ChatTreatment, type ChatVoucher, type Focus } from './respond'

const now = new Date('2026-12-08T10:00:00Z')

const client = (id: string, first_name: string, last_name: string, extra: Partial<ChatData['clients'][number]> = {}) => ({
  id, first_name, last_name, alternative_names: [], phone: null, birth_daymonth: null, deleted_at: null,
  created_at: '2026-01-01T00:00:00Z', import_source: null, has_questionnaire: false, ...extra,
})
const treatment = (id: string, client_id: string, date: string, extra: Partial<ChatTreatment> = {}): ChatTreatment => ({
  id, client_id, client_name: '', notes: null, treatment_date: `${date}T08:00:00Z`, price: 250, payment_method: 'bit',
  treatment_type_id: 's', type_name: 'שיאצו', deleted_at: null, client_is_test: false, ...extra,
})
const voucher: ChatVoucher = {
  id: 'v', voucher_number: 'N.234', status: 'new', version: 1, version_count: 1, receiver_name: 'דנה לוי',
  payer_name: 'רותי שמש', voucher_type: null, amount: 250, expiry_date: '2026-12-20', date_ordered: '2026-06-01',
  notes: null, deleted_at: null, used_at: null, receiver_client_id: null, payer_client_id: null, redeemed_client_id: null,
}

const data: ChatData = {
  clients: [client('1', 'דנה', 'לוי', { phone: '0501234567' }), client('2', 'דנה', 'כהן'), client('3', 'נועה', 'ברק'), client('4', 'גיל', 'ישן', { deleted_at: '2026-01-01' })],
  treatments: [
    treatment('a', '1', '2026-10-01'), treatment('b', '1', '2026-10-22'), treatment('c', '1', '2026-11-12', { payment_method: 'voucher' }),
    treatment('d', '3', '2026-11-30', { price: 300, payment_method: 'cash' }), treatment('gone', '1', '2026-12-01', { deleted_at: 'x' }),
  ],
  vouchers: [voucher],
}

const ask = (intent: Intent | null, q: string, focus: Focus | null = null) =>
  respond({ question: q, intent, focus, mentions: mask(q, data.clients, ['N.234'], ['רותי שמש']), data, now })
const all = (r: ReturnType<typeof ask>) => [r.text, ...r.lines.map((l) => l.text)].join(' | ')

describe('respond', () => {
  it('gives the last treatment with links, ignoring deleted ones, and focuses on it', () => {
    const r = ask('last_treatment', 'מתי דנה לוי הייתה?')
    expect(r.text).toContain('12/11/2026')
    expect(r.links.map((l) => l.href)).toEqual(['/admin/clients/1/treatments/c', '/admin/clients/1'])
    expect(r.focus).toEqual({ type: 'treatment', id: 'c' })
  })
  it('steps back one treatment from the one in focus', () => {
    const r = ask('previous_treatment', 'ומתי לפני זה?', { type: 'treatment', id: 'c' })
    expect(r.text).toContain('22/10/2026')
    expect(r.focus).toEqual({ type: 'treatment', id: 'b' })
  })
  it('asks which one when two clients match, and accepts the choice', () => {
    const r = ask('client_phone', 'מה הטלפון של דנה?')
    expect(r.choices.map((c) => c.focus.id)).toEqual(['1', '2'])
    expect(ask('client_phone', 'מה הטלפון של דנה?', { type: 'client', id: '1' }).text).toContain('0501234567')
  })
  it('asks for a name when there is none, and does not answer about an archived client', () => {
    expect(ask('visit_frequency', 'מה התדירות הגעה ממוצעת של לקוחה').text).toContain('איזו לקוחה')
    expect(ask('last_treatment', 'מתי גיל ישן הגיע').text).toContain('לא מצאתי')
  })
  it('computes average frequency and the expected return', () => {
    expect(ask('visit_frequency', 'תדירות של דנה לוי').text).toContain('21 ימים')
    expect(ask('next_visit', 'מתי דנה לוי תחזור').text).toContain('3/12/2026')
    expect(ask('next_visit', 'מתי נועה ברק תחזור').text).toContain('אין מספיק')
  })
  it('does not count voucher-paid treatments as money', () => {
    expect(ask('client_summary', 'כמה טיפולים דנה לוי עשתה השנה?').text).toContain('3 טיפולים')
    expect(ask('client_summary', 'כמה טיפולים דנה לוי עשתה השנה?').text).toContain('₪500')
    expect(ask('income', 'כמה הכנסתי בחודש שעבר?').text).toContain('₪300')
    expect(ask('payment_methods', 'כמה שולם במזומן בחודש שעבר?').text).toContain('₪300')
  })
  it('answers about vouchers by number, with the receiver linked and the outside payer as text', () => {
    const r = ask('voucher_parties', 'מי שילם על שובר 234?')
    expect(all(r)).toContain('רותי שמש')
    expect(r.lines.find((l) => l.text.includes('דנה לוי'))?.href).toBe('/admin/clients/1')
    expect(ask('voucher_redeemed', 'דנה לוי מימשה את השובר?').lines[0].text).toContain('N.234')
    expect(ask('voucher_parties', 'מי שילם על שובר 999?').text).toContain('לא מצאתי')
  })
  it('words a single item correctly', () => {
    expect(ask('client_vouchers', 'שוברים של דנה לוי').text).toContain('שובר אחד קשור ל')
    expect(ask('client_payments', 'כמה נועה ברק שילמה').text).toContain('בטיפול האחרון')
  })
  it('never answers a voucher question with something else', () => {
    const r = ask('client_phone', 'יש לדנה לוי שובר?')
    expect(r.text).toContain('כן')
    expect(r.lines[0].text).toContain('N.234')
    expect(r.lines[0].text).toContain('מאת רותי שמש')
    expect(ask('client_phone', 'מה עם דנה לוי').text).toContain('לא הבנתי')
    expect(ask('client_phone', 'יש שובר?', { type: 'client', id: '3' }).text).toContain('לא מצאתי שוברים')
  })
  it('reads "is there a voucher?" on a client card as being about that client', () => {
    const card: Focus = { type: 'client', id: '1' }
    for (const guess of ['vouchers_active', 'client_phone', null] as const) {
      expect(ask(guess, 'יש שובר?', card).text, String(guess)).toContain('כן, שובר אחד')
    }
    // Without anyone in view it stays a question about the clinic
    expect(ask('vouchers_active', 'כמה שוברים פעילים יש?').text).toContain('שובר פעיל')
    expect(ask('vouchers_active', 'כמה שוברים פעילים יש?', card).text).toContain('שובר פעיל')
  })
  it('needs 3 visits for frequency and for the long-absent list', () => {
    const two = { ...data, treatments: [treatment('x', '3', '2026-06-01'), treatment('y', '3', '2026-07-01')] }
    const run = (intent: Intent, q: string) => respond({ question: q, intent, focus: null, mentions: mask(q, two.clients, [], []), data: two, now })
    expect(run('visit_frequency', 'תדירות של נועה ברק').text).toContain('לפחות 3')
    expect(run('clients_lapsed', 'מי לא הגיעה הרבה זמן').lines).toEqual([])
  })
  it('says appointments are not available', () => expect(ask('appointments', 'מה יש לי ביום רביעי?').text).toContain('תורים'))
  it('suggests questions when the question was not understood', () => {
    const r = ask(null, 'מה מזג האוויר?')
    expect(r.text).toContain('לא הבנתי')
    expect(r.suggestions.length).toBeGreaterThan(0)
  })
  it('has an answer for every question type', () => {
    for (const intent of Object.keys(INTENTS) as Intent[]) expect(ask(intent, 'דנה לוי').text, intent).not.toBe('')
  })
})
