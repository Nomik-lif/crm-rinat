import { dateFormatter } from '@/lib/dates/formatter'

// Conversion between Israel wall time and UTC. Value format of <input type="datetime-local">.

export function toLocalInput(date: Date): string {
  const p = Object.fromEntries(
    dateFormatter('en-GB', {
      timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((x) => [x.type, x.value])
  )
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
}

/** Israel is UTC+2 or +3: keep the offset that reproduces the typed wall time (+3 first). */
export function fromLocalInput(value: string): Date | null {
  const wall = Date.parse(`${value}:00Z`)
  if (Number.isNaN(wall)) return null
  for (const hours of [3, 2]) {
    const date = new Date(wall - hours * 3_600_000)
    if (toLocalInput(date) === value) return date
  }
  return null
}
