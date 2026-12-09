import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(dir, entry.name)) : /\.tsx?$/.test(entry.name) ? [join(dir, entry.name)] : [],
  )

// Fetching fonts from Google during the build made builds fail at random, so the files live in the project
describe('fonts', () => {
  it('are never fetched from Google by the build', () => {
    const offenders = sources('src').filter((file) => !file.endsWith('.test.ts') && readFileSync(file, 'utf8').includes('next/font/google'))
    expect(offenders).toEqual([])
  })

  it('every font face points at a file that exists in the project', () => {
    const css = readFileSync('src/app/fonts.css', 'utf8')
    const urls = Array.from(css.matchAll(/url\('([^']+)'\)/g), (m) => m[1])
    expect(urls.length).toBeGreaterThan(0)
    expect(urls.filter((url) => !existsSync(join('src/app', url)))).toEqual([])
    for (const family of ['Heebo', 'Assistant', 'Frank Ruhl Libre']) expect(css).toContain(`font-family: '${family}';`)
  })
})
