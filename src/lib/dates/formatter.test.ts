import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { dateFormatter } from './formatter'

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })

describe('dateFormatter', () => {
  const noon = new Date('2026-03-04T22:30:00Z')

  it('formats like Intl.DateTimeFormat', () => {
    expect(dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' }).format(noon)).toBe('2026-03-05')
  })

  it('hands back the same formatter for the same settings, because creating one is costly', () => {
    expect(dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' })).toBe(dateFormatter('en-CA', { timeZone: 'Asia/Jerusalem' }))
  })

  it('keeps different settings apart', () => {
    expect(dateFormatter('en-CA', { timeZone: 'UTC' }).format(noon)).toBe('2026-03-04')
    expect(dateFormatter('en-GB', { timeZone: 'UTC' }).format(noon)).toBe('04/03/2026')
  })

  // A formatter created per row cost most of the control panel's time (Cloudflare error 1102)
  it('is the only place that creates date formatters', () => {
    const direct = files('src')
      .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.') && !f.endsWith('formatter.ts'))
      .filter((f) => /new Intl\.DateTimeFormat|toLocale(Date|Time)String/.test(readFileSync(f, 'utf8')))
    expect(direct).toEqual([])
  })
})
