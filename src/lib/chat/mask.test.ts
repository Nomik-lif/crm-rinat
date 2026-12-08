import { describe, expect, it } from 'vitest'
import { mask } from './mask'

const c = (id: string, first_name: string, last_name: string, alternative_names: string[] = []) =>
  ({ id, first_name, last_name, alternative_names })

const clients = [c('1', 'דנה', 'לוי', ['דנוש']), c('2', 'דנה', 'כהן'), c('3', 'טל', 'בר-און'), c('4', 'לילך', "צ'רני")]
const run = (q: string, extra: string[] = []) => mask(q, clients, ['N.234'], extra)
const ids = (q: string) => run(q).mentions.map((m) => m.map((x) => x.id))

describe('mask', () => {
  it('replaces a full name and says who it is', () => {
    expect(run('מתי דנה לוי הייתה אצלי?').masked).toBe('מתי {לקוחה} הייתה אצלי?')
    expect(ids('מתי דנה לוי הייתה אצלי?')).toEqual([['1']])
  })
  it('keeps every candidate for a shared first name', () => expect(ids('מתי דנה הגיעה')).toEqual([['1', '2']]))
  it('handles Hebrew prefix letters, nicknames, last names and apostrophes', () => {
    expect(run('כמה שולם מדנוש?').masked).toBe('כמה שולם מ{לקוחה}?')
    expect(run('איך מתקשרים לכהן').masked).toBe('איך מתקשרים ל{לקוחה}')
    expect(ids('מה הטלפון של לילך צרני')).toEqual([['4']])
  })
  it('does not turn part of a word into a name', () => expect(run('כמה טלפונים יש על השולחן').masked).toBe('כמה טלפונים יש על השולחן'))
  it('hides names that are not clients, with no candidates', () => {
    const r = run('מי זו רותי שמש?', ['רותי שמש'])
    expect(r.masked).toBe('מי זו {לקוחה}?')
    expect(r.mentions).toEqual([[]])
  })
  it('replaces voucher numbers however typed', () => {
    for (const q of ['מי שילם על שובר 234?', 'מי שילם על שובר מספר 234?', 'מי שילם על שובר n.234?']) {
      expect(run(q).masked).toContain('{מספר}')
      expect(run(q).masked).not.toContain('234')
      expect(run(q).vouchers).toEqual(['N.234'])
    }
    expect(run('N 999 נוצל?').vouchers).toEqual(['N.999'])
  })
  it('does not read an everyday word as a name on its own, but does with the last name', () => {
    const shelly = [c('9', 'שלי', 'אדר')]
    expect(mask('מה ההכנסות שלי?', shelly, [], []).mentions).toEqual([])
    expect(mask('מתי שלי אדר הגיעה?', shelly, [], []).masked).toBe('מתי {לקוחה} הגיעה?')
  })
  it('hides long digit strings such as phone numbers', () => expect(run('של מי 050-1234567?').masked).toBe('של מי {מספר}?'))
})
