import type { ClientSummary } from '../clients/search'
import { INTENTS } from './intents'

// Everything that identifies a person is swapped for a placeholder before a question leaves our server.

export type Named = Pick<ClientSummary, 'id' | 'first_name' | 'last_name' | 'alternative_names'>

export type Mentions<C extends Named = Named> = {
  masked: string
  /** One entry per name found: the clients it may mean (empty for a person who is not a client). */
  mentions: C[][]
  vouchers: string[]
}

export const CLIENT = '{לקוחה}'
export const NUMBER = '{מספר}'

const fold = (value: string) => value.replace(/['’׳`"]/g, '').toLowerCase()
const split = (value: string) => value.trim().split(/\s+/).filter(Boolean).map(fold)
// Letters that attach to the front of a Hebrew word, in the order the language allows:
// "and", then "that/when", then one of "the/to/from/in/like". So "שו" is not a prefix.
const PREFIX = /^ו?(כש|מש|ש)?(מה|ה|ל|מ|ב|כ)?$/

// Words of clinic questions that could otherwise be read as a prefix plus a short name (ל + בר)
const PLAIN_WORDS = new Set([
  ...Object.values(INTENTS).flatMap((i) => i.example.split(/[^א-ת]+/)),
  ...'שובר שוברים השובר השוברים בשובר לשובר מהשובר ושובר טיפול טיפולים תור תורים שילם שילמה לקוחה לקוחות'.split(' '),
])

// Common question words that are also first names; alone they are read as words, with a last name as the person
const EVERYDAY = new Set(['שלי', 'מי', 'כל', 'יום', 'שני'])

export function mask<C extends Named>(question: string, clients: C[], voucherNumbers: string[], extraNames: string[]): Mentions<C> {
  const vouchers: string[] = []
  const voucher = (digits: string) => {
    const known = voucherNumbers.find((n) => n.replace(/\D/g, '') === digits)
    vouchers.push(known ?? `N.${digits}`)
    return NUMBER
  }
  const text = question
    .replace(/(שובר(?:ים)?\s+(?:מס(?:פר|')?\s+)?)(?:[nN]\s*\.?\s*)?(\d+)/g, (_, lead: string, digits: string) => lead + voucher(digits))
    .replace(/\b[nN]\s*\.?\s*(\d+)/g, (_, digits: string) => voucher(digits))
    // Phone numbers and other long digit strings
    .replace(/\+?\d[\d\- ]{5,}\d/g, NUMBER)

  // Every way a person may be written, mapped to the clients it may mean
  const names = new Map<string, { words: string[]; clients: C[] }>()
  const add = (name: string, client: C | null) => {
    const words = split(name)
    if (words.join('').length < 2 || (words.length === 1 && EVERYDAY.has(words[0]))) return
    const key = words.join(' ')
    const entry = names.get(key) ?? { words, clients: [] }
    if (client && !entry.clients.includes(client)) entry.clients.push(client)
    names.set(key, entry)
  }
  for (const c of clients) {
    for (const first of [c.first_name, ...c.alternative_names]) {
      add(first, c)
      add(`${first} ${c.last_name}`, c)
    }
    add(c.last_name, c)
    add(`${c.last_name} ${c.first_name}`, c)
  }
  for (const name of extraNames) add(name, null)
  const entries = Array.from(names.values()).sort((a, b) => b.words.length - a.words.length)

  const tokens: { value: string; start: number; end: number }[] = []
  const word = /[א-תa-zA-Z0-9'’׳`"\-]+/g
  for (let m = word.exec(text); m; m = word.exec(text)) tokens.push({ value: fold(m[0]), start: m.index, end: m.index + m[0].length })

  const mentions: C[][] = []
  let masked = ''
  let copied = 0
  for (let i = 0; i < tokens.length; i++) {
    const fits = (words: string[], prefixed: boolean) => {
      if (i + words.length > tokens.length) return false
      const first = tokens[i].value
      const head = prefixed
        ? !PLAIN_WORDS.has(first) && first.endsWith(words[0]) && PREFIX.test(first.slice(0, first.length - words[0].length))
        : first === words[0]
      return head && words.every((w, k) => k === 0 || tokens[i + k].value === w)
    }
    // Longest name first; a word that is a name as it stands is not read as prefix + shorter name
    const exact = entries.find((e) => fits(e.words, false))
    const found = exact ?? entries.find((e) => fits(e.words, true))
    if (!found) continue
    const prefixLength = exact ? 0 : tokens[i].value.length - found.words[0].length
    masked += text.slice(copied, tokens[i].start + prefixLength) + CLIENT
    i += found.words.length - 1
    copied = tokens[i].end
    mentions.push(found.clients)
  }
  return { masked: masked + text.slice(copied), mentions, vouchers }
}
