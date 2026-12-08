import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { backup, readSettings } from './backup.mjs'

const dirs = []
const temp = () => { const d = mkdtempSync(join(tmpdir(), 'backup-')); dirs.push(d); return d }
afterEach(() => dirs.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })))

const json = (body, headers = {}) => new Response(JSON.stringify(body), { status: 200, headers })

/** A made-up Supabase: 2500 clients (three pages), one empty table, one picture in a folder, one login. */
function fake({ short = false, failFile = false } = {}) {
  const clients = Array.from({ length: 2500 }, (_, i) => ({ id: i, name: `n${i}` }))
  return async (url, init = {}) => {
    const u = new URL(url)
    if (u.pathname === '/rest/v1/') return json({ definitions: { clients: { properties: { id: {} } }, expenses: { properties: { id: {} } } } })
    if (u.pathname.startsWith('/rest/v1/')) {
      const rows = u.pathname.endsWith('/clients') ? clients : []
      const offset = Number(u.searchParams.get('offset'))
      const page = rows.slice(offset, offset + Number(u.searchParams.get('limit')))
      const total = rows.length + (short && rows.length ? 1 : 0)
      return json(page, { 'content-range': `${offset}-${offset + page.length}/${total}` })
    }
    if (u.pathname === '/auth/v1/admin/users') return json({ users: u.searchParams.get('page') === '1' ? [{ id: 'u1', email: 'a@example.test', created_at: 'x', secret: 's' }] : [] })
    if (u.pathname === '/storage/v1/bucket') return json([{ id: 'client-photos' }])
    if (u.pathname === '/storage/v1/object/list/client-photos') {
      const { prefix, offset } = JSON.parse(init.body)
      if (offset) return json([])
      return json(prefix === '' ? [{ name: 'c1', id: null }] : [{ name: 'p.jpg', id: 'f1' }])
    }
    if (u.pathname === '/storage/v1/object/client-photos/c1/p.jpg') return failFile ? new Response('no', { status: 500 }) : new Response('JPEG')
    return new Response('unexpected ' + u.pathname, { status: 404 })
  }
}

const run = (options) => {
  const outDir = temp()
  return { outDir, result: backup({ url: 'https://x.supabase.co', key: 'sb_secret_x', outDir, fetch: fake(options), log: () => {} }) }
}
const read = (dir, file) => readFileSync(join(dir, file), 'utf8')

describe('backup', () => {
  it('saves every row, picture and login, and a summary', async () => {
    const { outDir, result } = run()
    await expect(result).resolves.toEqual({ tables: { clients: 2500, expenses: 0 }, files: { 'client-photos': 1 }, logins: 1 })
    expect(JSON.parse(read(outDir, 'tables/clients.json'))).toHaveLength(2500)
    expect(read(outDir, 'files/client-photos/c1/p.jpg')).toBe('JPEG')
    expect(JSON.parse(read(outDir, 'logins.json'))).toEqual([{ id: 'u1', email: 'a@example.test', created_at: 'x' }])
    expect(JSON.parse(read(outDir, 'summary.json')).tables.clients).toBe(2500)
  })
  it('fails, without a summary, when fewer rows arrive than the database counts', async () => {
    const { outDir, result } = run({ short: true })
    await expect(result).rejects.toThrow(/clients/)
    expect(() => read(outDir, 'summary.json')).toThrow()
  })
  it('fails when a picture cannot be downloaded', async () => {
    await expect(run({ failFile: true }).result).rejects.toThrow(/p\.jpg/)
  })
})

describe('readSettings', () => {
  const text = (ref) => `NEXT_PUBLIC_SUPABASE_URL=https://${ref}.supabase.co\r\nSUPABASE_SERVICE_ROLE_KEY="sb_secret_x" \r\n`
  it('reads the address and key, dropping quotes and spaces', () => {
    expect(readSettings(text('ggtdotmxseqoptnvwfpk'), 'dev')).toEqual({ url: 'https://ggtdotmxseqoptnvwfpk.supabase.co', key: 'sb_secret_x' })
  })
  it('refuses a settings file that points at the other project', () => {
    expect(() => readSettings(text('ggtdotmxseqoptnvwfpk'), 'prod')).toThrow(/prod/)
  })
  it('refuses a file with a missing value', () => {
    expect(() => readSettings('NEXT_PUBLIC_SUPABASE_URL=https://ggtdotmxseqoptnvwfpk.supabase.co', 'dev')).toThrow(/SUPABASE_SERVICE_ROLE_KEY/)
  })
})
