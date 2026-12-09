import { describe, expect, it } from 'vitest'
import { defaultAmountForType } from './type-price'

const types = [
  { name: 'עיסוי 70 דקות', default_price: 300 },
  { name: 'שיאצו', default_price: null },
]

describe('defaultAmountForType', () => {
  it('returns the price of an exactly matching type', () => {
    expect(defaultAmountForType(types, 'עיסוי 70 דקות')).toBe('300')
    expect(defaultAmountForType(types, '  עיסוי 70 דקות ')).toBe('300')
  })
  it('returns null for free text, an empty field or a type without a price', () => {
    expect(defaultAmountForType(types, 'עיסוי זוגי')).toBeNull()
    expect(defaultAmountForType(types, '')).toBeNull()
    expect(defaultAmountForType(types, 'שיאצו')).toBeNull()
  })
})
