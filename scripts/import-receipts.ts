/**
 * One-off import of a receipt log into treatments.
 *
 *   npx vite-node scripts/import-receipts.ts --env dev           -> dry run: reads only, writes .local/receipts-import-plan.md
 *   npx vite-node scripts/import-receipts.ts --env dev --apply   -> writes to the dev database
 *   (--env prod only when asked)
 *
 * Input (git-ignored, personal and financial data):
 *   .local/receipts-2026-rows.json   the log rows, already without the rows to ignore
 *   .local/receipts-decisions.json   see Decisions below
 * Safe to repeat: treatments are matched by legacy_ref, so nothing is inserted twice.
 * The service-role key is read from an env file here and never appears in the app code.
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync, writeFileSync } from 'node:fs'
import {
  planReceipts, planRedemptions, type Decisions, type ImportClient, type ReceiptRow, type TypeKey, type UsedVoucher,
} from '../src/lib/treatments/receipts'
import type { Database } from '../src/types/database'

type ScriptDecisions = Decisions & {
  newClients?: { first_name: string; last_name: string }[]
  /** Client name -> spellings to remember under alternative_names */
  alternativeNames?: Record<string, string[]>
  /** Voucher number -> corrected amount */
  voucherAmounts?: Record<string, number>
}

const PROJECT_REFS = { dev: 'ggtdotmxseqoptnvwfpk', prod: 'qzyyofvgxiliuonutrao' } as const
const SOURCE = 'receipts_2026'
const YEAR_START = '2026-01-01'
// Inactive: they describe imported history and are not offered for new treatments
const TYPE_NAMES: Record<TypeKey, string> = { massage: 'עיסוי (כללי)', shiatsu: 'שיאצו (כללי)', general: 'טיפול (כללי)' }

const json = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T

function connect(env: keyof typeof PROJECT_REFS) {
  const envFile = env === 'dev' ? '.env.local' : '.env.production.local'
  const vars = Object.fromEntries(
    readFileSync(envFile, 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]),
  )
  const url = vars.NEXT_PUBLIC_SUPABASE_URL
  const key = vars.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error(`${envFile} must hold NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY`)
  if (!url.includes(PROJECT_REFS[env])) throw new Error(`${envFile} does not point at the ${env} project; refusing to continue`)
  console.log(`Database: ${env} (${PROJECT_REFS[env]})`)
  return createClient<Database>(url, key, { auth: { persistSession: false } })
}

type Db = ReturnType<typeof connect>

/** Stops the script on any database error. */
function ok<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new Error(error.message)
  return data as NonNullable<T>
}

async function readClients(db: Db) {
  return ok(await db.from('clients').select('id, first_name, last_name, legacy_ref, alternative_names').is('deleted_at', null))
}

const asImportClient = (c: { id: string; first_name: string; last_name: string; legacy_ref: string | null }): ImportClient =>
  ({ id: c.id, name: `${c.first_name} ${c.last_name}`, legacy_ref: c.legacy_ref })

/** Real vouchers used since the start of the year, with the amount of their latest version. */
async function readUsedVouchers(db: Db, corrections: Record<string, number>): Promise<UsedVoucher[]> {
  const rows = ok(await db.from('vouchers')
    .select('id, voucher_number, used_at, voucher_versions(version, amount, receiver_name)')
    .eq('status', 'used').gte('used_at', YEAR_START).is('deleted_at', null).is('treatment_id', null).order('voucher_number'))
  return rows.flatMap((v) => {
    const latest = [...v.voucher_versions].sort((a, b) => b.version - a.version)[0]
    if (!v.used_at || latest?.receiver_name?.startsWith('XXX_')) return []
    const amount = corrections[v.voucher_number] ?? (latest?.amount === null || latest?.amount === undefined ? null : Number(latest.amount))
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date(v.used_at))
    return [{ id: v.id, number: v.voucher_number, used_on: day, amount }]
  })
}

async function main() {
  const args = process.argv.slice(2)
  const env = args[args.indexOf('--env') + 1]
  if (env !== 'dev' && env !== 'prod') throw new Error('Use --env dev or --env prod')
  const applying = args.includes('--apply')

  const rows = json<ReceiptRow[]>('.local/receipts-2026-rows.json')
  const decisions = json<ScriptDecisions>('.local/receipts-decisions.json')
  const db = connect(env)

  let clients = await readClients(db)
  const missing = (decisions.newClients ?? []).filter((n) => !clients.some((c) => c.first_name === n.first_name && c.last_name === n.last_name))
  const importedAt = new Date().toISOString()
  if (applying && missing.length) {
    ok(await db.from('clients').insert(missing.map((n) => ({
      ...n, legacy_ref: `${n.first_name} ${n.last_name}`, import_source: SOURCE, imported_at: importedAt,
    }))).select('id'))
    clients = await readClients(db)
  }

  const known = clients.map(asImportClient).concat(
    applying ? [] : missing.map((n) => asImportClient({ ...n, id: 'new', legacy_ref: null })),
  )
  const receipts = planReceipts(rows, known, decisions)
  const redemptions = planRedemptions(await readUsedVouchers(db, decisions.voucherAmounts ?? {}), known, decisions)
  const planned = receipts.treatments.concat(redemptions.treatments)
  const skipped = receipts.skipped.concat(redemptions.skipped)

  const refs = planned.map((t) => t.legacy_ref)
  const repeated = refs.filter((r, i) => refs.indexOf(r) !== i)
  if (repeated.length) throw new Error(`Repeated references: ${repeated.join(', ')}`)
  const existing = ok(await db.from('treatments').select('legacy_ref').not('legacy_ref', 'is', null))
  const done = new Set(existing.map((t) => t.legacy_ref))
  const fresh = planned.filter((t) => !done.has(t.legacy_ref))

  const total = fresh.reduce((n, t) => n + (t.payment_method === 'voucher' ? 0 : t.price ?? 0), 0)
  const summary = [
    `Treatments to add: ${fresh.length} (already there: ${planned.length - fresh.length})`,
    `From receipts: ${receipts.treatments.length}; from used vouchers: ${redemptions.treatments.length}`,
    `Money on the new treatments (voucher visits excluded): ${total}`,
    `Voucher sales, no treatment: ${receipts.voucherSales}`,
    `Left out: ${skipped.length}`,
    `New clients: ${missing.length}`,
  ]
  writeFileSync('.local/receipts-import-plan.md', [
    '# Receipt import plan', '', ...summary.map((s) => `- ${s}`), '',
    '## Left out', ...skipped.map((s) => `- ${s.row ? `row ${s.row}` : 'voucher'}: ${s.who} - ${s.reason}`), '',
    '## Treatments', '| Date | Client | Type | Price | Paid by | Notes |', '|---|---|---|---|---|---|',
    ...planned.slice().sort((a, b) => a.treatment_date.localeCompare(b.treatment_date)).map((t) =>
      `| ${t.treatment_date.slice(0, 10)} | ${t.client_name} | ${TYPE_NAMES[t.type]} | ${t.price ?? ''} | ${t.payer_name ?? ''} | ${t.notes} |`),
  ].join('\n'), 'utf8')
  console.log(summary.join('\n'))

  if (!applying) return

  const types = ok(await db.from('treatment_types').select('id, name').in('name', Object.values(TYPE_NAMES)))
  const newTypes = Object.values(TYPE_NAMES).filter((name) => !types.some((t) => t.name === name))
  const allTypes = newTypes.length
    ? types.concat(ok(await db.from('treatment_types').insert(newTypes.map((name) => ({ name, is_active: false }))).select('id, name')))
    : types

  if (fresh.length) {
    // One statement: either every row goes in or none does
    const inserted = ok(await db.from('treatments').insert(fresh.map(({ client_name, type, ...t }) => ({
      ...t,
      treatment_type_id: allTypes.find((x) => x.name === TYPE_NAMES[type])!.id,
      import_source: SOURCE,
      imported_at: importedAt,
    }))).select('id, voucher_id, client_id'))
    // Point each used voucher at its visit
    for (const t of inserted.filter((x) => x.voucher_id)) {
      ok(await db.from('vouchers').update({ treatment_id: t.id, redeemed_client_id: t.client_id }).eq('id', t.voucher_id as string).is('treatment_id', null).select('id'))
    }
  }

  // Voucher versions are never edited: a corrected amount is a new version
  for (const [number, amount] of Object.entries(decisions.voucherAmounts ?? {})) {
    const voucher = ok(await db.from('vouchers').select('voucher_versions(*)').eq('voucher_number', number).is('deleted_at', null).single())
    const latest = [...voucher.voucher_versions].sort((a, b) => b.version - a.version)[0]
    if (Number(latest.amount) === amount) continue
    const { id, created_at, created_by, legacy_ref, ...content } = latest
    ok(await db.from('voucher_versions').insert({ ...content, version: latest.version + 1, amount }).select('id'))
  }

  for (const [name, spellings] of Object.entries(decisions.alternativeNames ?? {})) {
    const client = clients.find((c) => `${c.first_name} ${c.last_name}` === name)
    if (!client) throw new Error(`No client named ${name}`)
    const alternative_names = Array.from(new Set(client.alternative_names.concat(spellings)))
    ok(await db.from('clients').update({ alternative_names }).eq('id', client.id).select('id'))
  }
  console.log(`Applied: ${fresh.length} treatments`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
