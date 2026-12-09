import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Every link that scrolls into view is otherwise pre-loaded, and each pre-load runs the sign-in check.
// A page with many links then hits Supabase's rate limit, and a refused pre-load is remembered as
// "signed out", so the link stops working.
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })

describe('links', () => {
  it('only AppLink imports next/link, so no page pre-loads its links', () => {
    const direct = files('src')
      .filter((f) => f.endsWith('.tsx') && !f.endsWith('AppLink.tsx'))
      .filter((f) => readFileSync(f, 'utf8').includes("from 'next/link'"))
    expect(direct).toEqual([])
  })
})
