import { describe, expect, it } from 'vitest'
import { partyClientId } from './party'

const client = (id: string, first_name: string, last_name: string, alternative_names: string[] = [], deleted_at: string | null = null) =>
  ({ id, first_name, last_name, alternative_names, deleted_at })

const clients = [
  client('a', 'דנה', 'לוי-כץ', ['דנה כץ', 'דנוש']),
  client('b', 'רון', "צ'רני"),
  client('c', 'טל', 'שחר'),
  client('d', 'טל', 'שחר'),
  client('e', 'נועה', 'ברק', [], '2026-01-01'),
]

describe('partyClientId', () => {
  it('uses the stored client when the voucher has one', () => expect(partyClientId('כל שם', 'z', clients)).toBe('z'))
  it('finds a client by full name, ignoring spacing and apostrophes', () => {
    expect(partyClientId(' דנה  לוי-כץ ', null, clients)).toBe('a')
    expect(partyClientId('רון צרני', null, clients)).toBe('b')
  })
  it('finds a client by another full name, or a nickname with the last name', () => {
    expect(partyClientId('דנה כץ', null, clients)).toBe('a')
    expect(partyClientId('דנוש לוי-כץ', null, clients)).toBe('a')
  })
  it('does not guess from a first name or nickname alone', () => {
    expect(partyClientId('דנה', null, clients)).toBeNull()
    expect(partyClientId('דנוש', null, clients)).toBeNull()
  })
  it('does not link when two clients share the name, or the only one is archived', () => {
    expect(partyClientId('טל שחר', null, clients)).toBeNull()
    expect(partyClientId('נועה ברק', null, clients)).toBeNull()
  })
  it('is null without a name', () => expect(partyClientId(null, null, clients)).toBeNull())
})

describe('partyClientId speed', () => {
  // Cloudflare limits processing time per page: the clients must not be re-read for every voucher
  it('reads the client names once however many vouchers are matched', () => {
    let reads = 0
    const counted = clients.map((c) => ({
      ...c,
      get alternative_names() {
        reads += 1
        return c.alternative_names
      },
    }))
    reads = 0
    for (let i = 0; i < 50; i += 1) partyClientId('דנה כץ', null, counted)
    expect(reads).toBeLessThanOrEqual(counted.length * 2)
  })
  it('counts one client once when two of their names read the same', () => {
    const twice = [client('f', 'גל', 'אור', ['גל אור'])]
    expect(partyClientId('גל אור', null, twice)).toBe('f')
  })
})
