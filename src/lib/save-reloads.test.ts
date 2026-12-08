import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Each server render costs Cloudflare CPU time, and one save used to render the card four times,
// until Cloudflare refused pages (error 1102). A save must navigate once.
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })

const read = (path: string) => readFileSync(path, 'utf8')

describe('page loads after a save', () => {
  it('no screen both navigates and refreshes', () => {
    const both = files('src')
      .filter((f) => f.endsWith('.tsx'))
      .filter((f) => read(f).includes('router.push(') && read(f).includes('router.refresh()'))
    expect(both).toEqual([])
  })

  it('removing the confirmation from the address does not navigate', () => {
    expect(read('src/components/admin/Toast.tsx')).not.toMatch(/router\.(replace|push|refresh)/)
  })

  // Without router.refresh(), this is what keeps screens from showing data from before the save
  it('the browser never reuses a page it already showed', () => {
    expect(read('next.config.js')).toContain('staleTimes: { dynamic: 0 }')
  })
})
