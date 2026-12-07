/**
 * One-off onboarding import of the legacy client name list.
 *
 *   npx vite-node scripts/import-clients.ts                       -> dry run, writes .local/clients-import-report.txt
 *   npx vite-node scripts/import-clients.ts --apply --env dev     -> writes to the dev database
 *   npx vite-node scripts/import-clients.ts --apply --env prod    -> writes to production (only when asked)
 *
 * Input (git-ignored, holds personal names): .local/legacy-client-names.txt, one name per line.
 * Optional decisions: .local/clients-decisions.json  { "male": ["full name as in the list"] }
 * Lines without a last name are skipped: every client must have one.
 * Safe to repeat: every client is matched by legacy_ref, so nothing is inserted twice.
 * The service-role key is read from an env file here and never appears in the app code.
 */
import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseLegacyName } from '../src/lib/clients/legacy'

type Decisions = { male?: string[] }

const PROJECT_REFS = { dev: 'ggtdotmxseqoptnvwfpk', prod: 'qzyyofvgxiliuonutrao' } as const
const SOURCE = 'legacy_onboarding'

function buildPlan() {
  const lines = readFileSync('.local/legacy-client-names.txt', 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const path = '.local/clients-decisions.json'
  const decisions: Decisions = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
  const male = new Set(decisions.male ?? [])

  const parsed = lines.map(parseLegacyName)
  const refs = parsed.map((p) => p.legacy_ref)
  const unmatched = Array.from(male).filter((name) => !refs.includes(name))
  if (unmatched.length) throw new Error(`Names in the male list that are not in the client list: ${unmatched.join(', ')}`)
  const repeated = refs.filter((r, i) => refs.indexOf(r) !== i)
  if (repeated.length) throw new Error(`Repeated names in the list: ${repeated.join(', ')}`)

  return {
    clients: parsed
      .filter((p) => p.last_name)
      .map((p) => ({
        first_name: p.first_name, last_name: p.last_name, legacy_ref: p.legacy_ref,
        gender: male.has(p.legacy_ref) ? 'male' : 'female',
      })),
    skipped: parsed.filter((p) => !p.last_name).map((p) => p.legacy_ref),
    removedIds: parsed.filter((p) => p.removedId).map((p) => p.legacy_ref),
  }
}

async function apply(plan: ReturnType<typeof buildPlan>, env: keyof typeof PROJECT_REFS) {
  const envFile = env === 'dev' ? '.env.local' : '.env.production.local'
  const vars = Object.fromEntries(
    readFileSync(envFile, 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
  )
  const url = vars.NEXT_PUBLIC_SUPABASE_URL
  const key = vars.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error(`${envFile} must hold NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY`)
  if (!url.includes(PROJECT_REFS[env])) throw new Error(`${envFile} does not point at the ${env} project; refusing to write`)
  console.log(`Writing to the ${env} database (${PROJECT_REFS[env]})`)

  const db = createClient(url, key, { auth: { persistSession: false } })
  const { data: existing, error: readError } = await db.from('clients').select('legacy_ref').not('legacy_ref', 'is', null)
  if (readError) throw new Error(readError.message)
  const done = new Set((existing ?? []).map((c) => c.legacy_ref))

  const importedAt = new Date().toISOString()
  const rows = plan.clients.filter((c) => !done.has(c.legacy_ref)).map((c) => ({ ...c, import_source: SOURCE, imported_at: importedAt }))
  if (rows.length) {
    // One statement: either every row goes in or none does
    const { error } = await db.from('clients').insert(rows)
    if (error) throw new Error(error.message)
  }
  console.log(`Inserted ${rows.length}; already there ${plan.clients.length - rows.length}`)
}

async function main() {
  const args = process.argv.slice(2)
  const plan = buildPlan()
  const report = [
    `To import: ${plan.clients.length}`,
    `Male: ${plan.clients.filter((c) => c.gender === 'male').length}`,
    `Skipped (no last name): ${plan.skipped.length} - ${plan.skipped.join(', ')}`,
    `ID number removed: ${plan.removedIds.length} - ${plan.removedIds.join(', ')}`,
    '',
    ...plan.clients.map((c) => `${c.first_name} | ${c.last_name} | ${c.gender}`),
  ].join('\n')
  writeFileSync('.local/clients-import-report.txt', report, 'utf8')
  console.log(report.split('\n').slice(0, 4).join('\n'))

  if (args.includes('--apply')) {
    const env = args[args.indexOf('--env') + 1]
    if (env !== 'dev' && env !== 'prod') throw new Error('Use --env dev or --env prod')
    await apply(plan, env)
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
