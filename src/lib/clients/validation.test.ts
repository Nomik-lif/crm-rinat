import { describe, expect, it } from 'vitest'
import { consentDates, emptyClientForm, parseClientForm, type ClientFormValues } from './validation'

const parse = (over: Partial<ClientFormValues>) =>
  parseClientForm({ ...emptyClientForm, first_name: 'XXX_דנה', last_name: 'לוי', ...over })
const data = (over: Partial<ClientFormValues>) => {
  const r = parse(over)
  if (!r.ok) throw new Error(JSON.stringify(r.errors))
  return r.data
}
const errorsOf = (over: Partial<ClientFormValues>) => {
  const r = parse(over)
  return r.ok ? {} : r.errors
}

describe('parseClientForm', () => {
  it('requires first and last name', () => {
    const e = errorsOf({ first_name: '  ', last_name: ' ' })
    expect(e.first_name).toBeTruthy()
    expect(e.last_name).toBeTruthy()
  })
  it('offers only female and male', () => expect(errorsOf({ gender: 'other' }).gender).toBeTruthy())
  it('pads birthday', () => expect(data({ birth_daymonth: '3/5' }).birth_daymonth).toBe('03/05'))
  it('leap day', () => {
    expect(data({ birth_daymonth: '29/02' }).birth_daymonth).toBe('29/02')
    expect(data({ birth_daymonth: '29/02', birth_year: '2000' }).birth_year).toBe(2000)
    expect(errorsOf({ birth_daymonth: '29/02', birth_year: '2001' }).birth_daymonth).toBeTruthy()
  })
  it.each(['31/04', '00/01', '12/13', 'abc'])('rejects impossible date %s', (d) =>
    expect(errorsOf({ birth_daymonth: d }).birth_daymonth).toBeTruthy())
  it.each(['1899', '2999', '19x0'])('rejects birth year %s', (y) =>
    expect(errorsOf({ birth_year: y }).birth_year).toBeTruthy())
  it('price', () => {
    expect(data({ special_price: '250' }).special_price).toBe(250)
    expect(data({ special_price: '0' }).special_price).toBe(0)
    expect(errorsOf({ special_price: '2.5' }).special_price).toBeTruthy()
    expect(errorsOf({ special_price: '-1' }).special_price).toBeTruthy()
  })
  it('email', () => {
    expect(data({ email: '' }).email).toBeNull()
    expect(errorsOf({ email: 'abc' }).email).toBeTruthy()
  })
  it('never writes referral_source', () => expect(data({})).not.toHaveProperty('referral_source'))
})

describe('consentDates', () => {
  const now = new Date('2026-12-06T10:00:00Z')
  it('records consent and revocation', () => {
    expect(consentDates(false, true, now)).toEqual({ marketing_consent_at: now.toISOString(), marketing_revoked_at: null })
    expect(consentDates(true, false, now)).toEqual({ marketing_revoked_at: now.toISOString() })
  })
  it('leaves dates alone when unchanged', () => {
    expect(consentDates(true, true, now)).toEqual({})
    expect(consentDates(false, false, now)).toEqual({})
  })
})

describe('alternative names', () => {
  const namesOf = (alternative_names: string) => {
    const r = parseClientForm({ ...emptyClientForm, first_name: 'XXX_דנה', last_name: 'לוי', alternative_names })
    return r.ok ? r.data.alternative_names : null
  }
  it('splits on commas, trims, and drops blanks and repeats', () => {
    expect(namesOf(' דני , דנוש,, דני ')).toEqual(['דני', 'דנוש'])
    expect(namesOf('')).toEqual([])
  })
})

describe('imported (legacy) clients', () => {
  const values = { ...emptyClientForm, first_name: 'אביגיל', last_name: '' }
  it('may be saved without a last name', () => {
    expect(parseClientForm(values, { imported: true }).ok).toBe(true)
  })
  it('still need a first name, and new clients still need a last name', () => {
    expect(parseClientForm({ ...values, first_name: ' ' }, { imported: true }).ok).toBe(false)
    expect(parseClientForm(values).ok).toBe(false)
  })
})
