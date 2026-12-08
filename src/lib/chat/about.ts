import type { Focus } from './respond'

// What the question section on a card is about: the item, its title and a few ready questions.

type Rows = {
  clients: { id: string; first_name: string; last_name: string }[]
  treatments: { id: string; client_id: string }[]
  vouchers: { id: string; voucher_number: string }[]
}

export function aboutItem(value: string | undefined, data: Rows): { focus: Focus; label: string; tooltip: string; suggestions: string[] } | null {
  const [type, id] = (value ?? '').split(':')
  const name = (clientId: string | undefined) => {
    const c = data.clients.find((x) => x.id === clientId)
    return c ? `${c.first_name} ${c.last_name}` : null
  }
  if (type === 'client') {
    const who = name(id)
    return who ? {
      focus: { type, id }, label: who, tooltip: `שאלות על ${who}`,
      suggestions: [`מתי ${who} הייתה בפעם האחרונה?`, `מה התדירות הגעה ממוצעת של ${who}?`, `מתי ${who} צפוייה לחזור שוב?`],
    } : null
  }
  if (type === 'treatment') {
    const who = name(data.treatments.find((t) => t.id === id)?.client_id)
    return who ? {
      focus: { type, id }, label: `טיפול של ${who}`, tooltip: `שאלות על טיפול של ${who}`,
      suggestions: ['ומתי הטיפול שלפני זה?', `כמה ${who} שילמה בטיפולים האחרונים?`],
    } : null
  }
  if (type === 'voucher') {
    const voucher = data.vouchers.find((v) => v.id === id)
    return voucher ? {
      focus: { type, id }, label: `שובר ${voucher.voucher_number}`, tooltip: `שאלות על ${voucher.voucher_number}`,
      suggestions: [`מי שילם על שובר ${voucher.voucher_number}?`, `שובר ${voucher.voucher_number} נוצל?`],
    } : null
  }
  return null
}
