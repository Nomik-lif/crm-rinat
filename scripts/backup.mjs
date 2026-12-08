/**
 * Read-only backup of one Supabase project to a folder on this computer:
 * every table (JSON), every stored picture, and the list of logins (without passwords).
 * The database structure itself is already in git (supabase/migrations).
 *
 *   node scripts/backup.mjs dev     (settings: .env.local)
 *   node scripts/backup.mjs prod    (settings: .env.production.local)
 *
 * Output: <your user folder>/crm-rinat-backups/<env>-<date>-<time>/ . It holds real client data:
 * keep it private and never put it in git. No dependencies, so it runs with plain Node.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const PROJECT_REFS = { dev: 'ggtdotmxseqoptnvwfpk', prod: 'qzyyofvgxiliuonutrao' }
const ENV_FILES = { dev: '.env.local', prod: '.env.production.local' }
const PAGE = 1000

/** Address and secret key from an env file; refuses a file that points at the other project. */
export function readSettings(text, env) {
  const values = Object.fromEntries(
    text.split(/\r?\n/).map((line) => /^\s*([A-Z0-9_]+)\s*=(.*)$/.exec(line)).filter(Boolean)
      .map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, '')]),
  )
  const url = values.NEXT_PUBLIC_SUPABASE_URL
  const key = values.SUPABASE_SERVICE_ROLE_KEY
  if (!url) throw new Error(`${ENV_FILES[env]} is missing NEXT_PUBLIC_SUPABASE_URL`)
  if (!key) throw new Error(`${ENV_FILES[env]} is missing SUPABASE_SERVICE_ROLE_KEY`)
  if (!url.includes(PROJECT_REFS[env])) throw new Error(`${ENV_FILES[env]} does not point at the ${env} project`)
  return { url: url.replace(/\/$/, ''), key }
}

/** Saves everything into outDir. Throws on anything incomplete; summary.json is written only on success. */
export async function backup({ url, key, outDir, fetch = globalThis.fetch, log = console.log }) {
  // Older (JWT) keys are also needed as a bearer token; the newer sb_secret_ keys are not tokens
  const auth = { apikey: key, ...(key.startsWith('eyJ') ? { authorization: `Bearer ${key}` } : {}) }

  async function request(path, init = {}) {
    const response = await fetch(url + path, { ...init, headers: { ...auth, ...init.headers } })
    if (!response.ok) throw new Error(`${path.split('?')[0]} answered ${response.status}`)
    return response
  }
  const save = (file, content) => {
    const target = join(outDir, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  const summary = { tables: {}, files: {}, logins: 0 }

  // Tables: the API describes every table it serves
  const { definitions } = await (await request('/rest/v1/')).json()
  for (const table of Object.keys(definitions).sort()) {
    const order = definitions[table].properties?.id ? '&order=id' : ''
    const rows = []
    let total = 0
    do {
      const response = await request(`/rest/v1/${table}?select=*${order}&limit=${PAGE}&offset=${rows.length}`, { headers: { prefer: 'count=exact' } })
      const page = await response.json()
      total = Number(response.headers.get('content-range')?.split('/')[1])
      rows.push(...page)
      if (!page.length) break
    } while (rows.length < total)
    if (rows.length !== total) throw new Error(`${table}: saved ${rows.length} rows but the database counts ${total}`)
    save(`tables/${table}.json`, JSON.stringify(rows, null, 1))
    summary.tables[table] = rows.length
    log(`  ${table}: ${rows.length}`)
  }

  // Stored files, folder by folder (a folder is an entry without an id)
  for (const { id: bucket } of await (await request('/storage/v1/bucket')).json()) {
    let count = 0
    const walk = async (prefix) => {
      for (let offset = 0; ; offset += PAGE) {
        const entries = await (await request(`/storage/v1/object/list/${bucket}`, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ prefix, limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } }),
        })).json()
        for (const entry of entries) {
          const path = prefix ? `${prefix}/${entry.name}` : entry.name
          if (entry.id === null) await walk(path)
          else {
            const file = await request(`/storage/v1/object/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`)
            save(`files/${bucket}/${path}`, Buffer.from(await file.arrayBuffer()))
            count++
          }
        }
        if (entries.length < PAGE) return
      }
    }
    await walk('')
    summary.files[bucket] = count
    log(`  files in ${bucket}: ${count}`)
  }

  // Logins: who they are, never passwords
  const logins = []
  for (let page = 1; ; page++) {
    const { users } = await (await request(`/auth/v1/admin/users?page=${page}&per_page=200`)).json()
    logins.push(...users.map(({ id, email, created_at }) => ({ id, email, created_at })))
    if (users.length < 200) break
  }
  save('logins.json', JSON.stringify(logins, null, 1))
  summary.logins = logins.length
  log(`  logins: ${logins.length}`)

  save('summary.json', JSON.stringify({ taken_at: new Date().toISOString(), ...summary }, null, 1))
  return summary
}

async function main(env) {
  if (!PROJECT_REFS[env]) throw new Error('Say which database to back up: dev or prod')
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  // Also looks in the main project folder when this copy sits in .claude/worktrees/<name>
  const places = [process.cwd(), root, resolve(root, '../../..')]
  const envFile = places.map((dir) => join(dir, ENV_FILES[env])).find((file) => existsSync(file))
  if (!envFile) throw new Error(`${ENV_FILES[env]} was not found in:\n  ${places.join('\n  ')}`)

  const stamp = new Date().toLocaleString('sv-SE').replace(/:\d\d$/, '').replace(' ', '-').replace(':', '')
  const outDir = join(homedir(), 'crm-rinat-backups', `${env}-${stamp}`)
  console.log(`Backing up the ${env} database (read only) to:\n  ${outDir}`)
  await backup({ ...readSettings(readFileSync(envFile, 'utf8'), env), outDir })
  console.log('Done. The folder holds real client data: keep it private.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2]).catch((error) => {
    console.error(`BACKUP FAILED: ${error.message}`)
    process.exitCode = 1
  })
}
