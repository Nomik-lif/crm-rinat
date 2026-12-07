import { describe, expect, it } from 'vitest'
import { parseLegacyName } from './legacy'

describe('parseLegacyName', () => {
  it('takes the first word as first name and the rest as last name', () => {
    expect(parseLegacyName('  פלונית  בת   דוגמה ')).toMatchObject({ first_name: 'פלונית', last_name: 'בת דוגמה' })
  })
  it('keeps bracketed text as part of the last name', () => {
    expect(parseLegacyName('פלונית דוגמה (כינוי)')).toMatchObject({ last_name: 'דוגמה (כינוי)' })
    expect(parseLegacyName('פלונית (מקום)')).toMatchObject({ first_name: 'פלונית', last_name: '(מקום)' })
    expect(parseLegacyName('פלוני (כינוי) בן דוגמה')).toMatchObject({ last_name: '(כינוי) בן דוגמה' })
  })
  it('never keeps an ID number, in the name or in the reference', () => {
    const r = parseLegacyName('פלונית דוגמה (123456789)')
    expect(r).toEqual({ first_name: 'פלונית', last_name: 'דוגמה', legacy_ref: 'פלונית דוגמה', removedId: true })
    expect(parseLegacyName('פלונית דוגמה 123456789').last_name).toBe('דוגמה')
  })
  it('leaves the last name empty for a single word', () => {
    expect(parseLegacyName('פלונית')).toMatchObject({ first_name: 'פלונית', last_name: '' })
  })
})
