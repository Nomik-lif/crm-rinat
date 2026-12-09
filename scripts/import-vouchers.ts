/**
 * One-off import of the legacy voucher sheet into the CRM.
 *
 *   npx vite-node scripts/import-vouchers.ts                       -> dry run, writes .local/vouchers-import-report.txt
 *   npx vite-node scripts/import-vouchers.ts --apply --env dev     -> writes to the dev database
 *   npx vite-node scripts/import-vouchers.ts --apply --env prod    -> writes to production (only when asked)
 *
 * Input (git-ignored, holds personal names): .local/manual.json and .local/form.json, the raw cell rows of the two sheet tabs.
 * Optional decisions: .local/vouchers-decisions.json  { "duplicates": [{"kept":"N.326","duplicate":"N.241"}], "keepCopies": ["N.303"] }
 * Safe to repeat: every row is matched by its legacy_ref, so nothing is inserted twice.
 * The service-role key is read from an env file here and never appears in the app code.
 */
import { createClient } from '@supabase/supabase-js'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { isCanonicalVoucherNumber } from '../src/lib/vouchers/id'
import {
  findDuplicatePairs, parseFormRow, parseManualRow, type LegacyRow, type ParsedLegacyVoucher,
} from '../src/lib/vouchers/legacy'

type Decisions = {
  duplicates?: { kept: string; duplicate: string }[]
  keepCopies?: string[]
  amountOverrides?: Record<string, number>
}

type PlannedVersion = ParsedLegacyVoucher
type PlannedVoucher = {
  number: string
  legacy_ref: string
  status: ParsedLegacyVoucher['status']
  date_ordered: string | null
  used_at: string | null
  is_compensation: boolean
  duplicate_of: string | null
  versions: PlannedVersion[]
  droppedCopies: ParsedLegacyVoucher[]
}

const PROJECT_REFS = { dev: 'ggtdotmxseqoptnvwfpk', prod: 'qzyyofvgxiliuonutrao' } as const

const readJson = <T>(path: string, fallback?: T): T => {
  if (!existsSync(path)) {
    if (fallback !== undefined) return fallback
    throw new Error(`Missing file: ${path}`)
  }
  return JSON.parse(readFileSync(path, 'utf8')) as T
}

/** Builds what would be written: one voucher per number, one version per kept sheet row. */
const rejected: string[] = []

function buildPlan(manual: string[][], form: string[][], decisions: Decisions): PlannedVoucher[] {
  const keepCopies = new Set(decisions.keepCopies ?? [])
  const plan: PlannedVoucher[] = []

  manual.forEach((cells, i) => {
    const row: LegacyRow = { tab: 'manual', row: 3 + i, cells }
    const v = parseManualRow(row)
    if (!v) return
    plan.push({
      number: v.voucher_number, legacy_ref: v.legacy_ref, status: v.status, date_ordered: v.date_ordered,
      used_at: v.used_at, is_compensation: v.is_compensation, duplicate_of: null, versions: [v], droppedCopies: [],
    })
  })

  // Form rows: every row is a revision of its number, in sheet order
  const byNumber = new Map<string, ParsedLegacyVoucher[]>()
  form.forEach((cells, i) => {
    const v = parseFormRow({ tab: 'form', row: 2 + i, cells })
    byNumber.set(v.voucher_number, [...(byNumber.get(v.voucher_number) ?? []), v])
  })
  for (const [number, rows] of Array.from(byNumber.entries())) {
    const real = rows.filter((r) => !r.versionOf)
    const copies = rows.filter((r) => r.versionOf)
    // A copy marked cancelled is dropped when a real row exists, unless the user asked to keep it
    let kept = real.length === 0 || keepCopies.has(number) ? rows : real
    const last = real.length ? real[real.length - 1] : rows[rows.length - 1]
    // A voucher that is already used keeps only its latest revision
    if (last.status === 'used') kept = [last]
    const dropped = rows.filter((r) => !kept.includes(r))
    void copies
    plan.push({
      number, legacy_ref: kept[0].legacy_ref, status: real.length ? last.status : 'cancelled',
      date_ordered: last.date_ordered, used_at: last.used_at, is_compensation: false, duplicate_of: null,
      versions: kept, droppedCopies: dropped,
    })
  }

  // A blank or odd ID cannot be a voucher number: leave it out of the plan, and say so in the report
  const bad = plan.filter((p) => !isCanonicalVoucherNumber(p.number))
  rejected.push(...bad.map((p) => `${p.legacy_ref}: "${p.number}" (${p.versions.length} row(s), first receiver ${p.versions[0].receiver_name ?? '-'})`))
  plan.splice(0, plan.length, ...plan.filter((p) => isCanonicalVoucherNumber(p.number)))

  // Amounts the user corrected by hand (a stray cell in the sheet)
  for (const p of plan) {
    const fixed = (decisions.amountOverrides ?? {})[p.number]
    if (fixed !== undefined) p.versions = p.versions.map((v) => ({ ...v, amount: fixed }))
  }

  const byNum = new Map(plan.map((p) => [p.number, p]))
  for (const d of decisions.duplicates ?? []) {
    const dup = byNum.get(d.duplicate)
    if (dup && byNum.has(d.kept)) {
      dup.status = 'duplicate'
      dup.duplicate_of = d.kept
    }
  }
  return plan
}

function report(plan: PlannedVoucher[]): string {
  const lines: string[] = []
  const count = (s: string) => plan.filter((p) => p.status === s).length
  lines.push(`Vouchers: ${plan.length}  (new ${count('new')}, used ${count('used')}, cancelled ${count('cancelled')}, duplicate ${count('duplicate')})`)
  lines.push(`Versions: ${plan.reduce((n, p) => n + p.versions.length, 0)}`)
  lines.push('')
  lines.push('== Rows NOT imported: blank or unreadable voucher ID ==')
  lines.push(...rejected)
  lines.push('')
  lines.push('== Rows with flags (partial dates, odd cells) ==')
  for (const p of plan) for (const v of p.versions) if (v.flags.length) lines.push(`${p.number} [${v.legacy_ref}]: ${v.flags.join(' | ')}`)
  lines.push('')
  lines.push('== Cancelled copies not imported (another real row exists for the number) ==')
  for (const p of plan) for (const v of p.droppedCopies) lines.push(`${p.number} [${v.legacy_ref}] receiver=${v.receiver_name ?? '-'} note=${v.notes ?? '-'}`)
  lines.push('')
  lines.push('== Possible duplicates (note names another existing voucher) ==')
  const all = plan.flatMap((p) => p.versions.map((v) => ({ ...v, voucher_number: p.number, status: p.status })))
  for (const pair of findDuplicatePairs(all)) lines.push(`${pair.duplicate} may duplicate ${pair.kept}`)
  lines.push('')
  lines.push('== Vouchers with several versions ==')
  for (const p of plan) if (p.versions.length > 1) lines.push(`${p.number}: ${p.versions.length} versions, status ${p.status}`)
  lines.push('')
  lines.push('== Vouchers with a note or compensation ==')
  for (const p of plan) {
    const note = p.versions[p.versions.length - 1].notes
    if (note) lines.push(`${p.number}${p.is_compensation ? ' (compensation)' : ''}: ${note}`)
  }
  return lines.join('\n')
}

async function apply(plan: PlannedVoucher[], env: 'dev' | 'prod'): Promise<void> {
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
  const ids = new Map<string, string>()
  let inserted = 0
  let skipped = 0

  // Pass 1: vouchers and their versions
  for (const p of plan) {
    const { data: existing, error: findErr } = await db.from('vouchers').select('id, voucher_number').eq('legacy_ref', p.legacy_ref).maybeSingle()
    if (findErr) throw new Error(`${p.number}: ${findErr.message}`)
    // Sheet rows are identified by position; if rows moved, the stored voucher is someone else's: never trust it
    if (existing && existing.voucher_number !== p.number) {
      console.log(`CONFLICT ${p.legacy_ref}: database has ${existing.voucher_number}, sheet has ${p.number}. Skipped; check the sheet.`)
      skipped++
      continue
    }
    let id = existing?.id as string | undefined
    if (!id) {
      const { data, error } = await db.from('vouchers').insert({
        voucher_number: p.number, status: p.status, date_ordered: p.date_ordered, used_at: p.used_at,
        is_compensation: p.is_compensation, source: 'legacy_import', legacy_ref: p.legacy_ref, import_source: 'legacy_onboarding', imported_at: new Date().toISOString(),
      }).select('id').single()
      if (error) {
        console.log(`SKIP ${p.number}: ${error.message}`)
        skipped++
        continue
      }
      id = data.id
      inserted++
    }
    ids.set(p.number, id as string)
    for (const [i, v] of Array.from(p.versions.entries())) {
      const { data: have } = await db.from('voucher_versions').select('id, voucher_id').eq('legacy_ref', v.legacy_ref).maybeSingle()
      if (have && have.voucher_id !== id) console.log(`CONFLICT ${v.legacy_ref}: stored under another voucher. Skipped.`)
      if (have) continue
      const { error } = await db.from('voucher_versions').insert({
        voucher_id: id, version: i + 1, receiver_name: v.receiver_name, payer_name: v.payer_name, voucher_type: v.voucher_type,
        amount: v.amount, expiry_date: v.expiry_date, content: v.content, notes: v.notes, pdf_url: v.pdf_url, jpg_url: v.jpg_url,
        legacy_ref: v.legacy_ref,
      })
      if (error) console.log(`VERSION FAIL ${p.number} ${v.legacy_ref}: ${error.message}`)
    }
  }

  // Pass 2: confirmed duplicates point at the voucher they duplicate
  for (const p of plan) {
    if (!p.duplicate_of) continue
    const id = ids.get(p.number)
    const of = ids.get(p.duplicate_of)
    if (id && of) await db.from('vouchers').update({ duplicate_of: of, status: 'duplicate' }).eq('id', id)
  }
  console.log(`Done. Inserted ${inserted} vouchers, skipped ${skipped}, ${plan.length - inserted - skipped} already there.`)
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const manual = readJson<string[][]>('.local/manual.json')
  const form = readJson<string[][]>('.local/form.json')
  const decisions = readJson<Decisions>('.local/vouchers-decisions.json', {})
  const plan = buildPlan(manual, form, decisions)
  const text = report(plan)
  writeFileSync('.local/vouchers-import-report.txt', text, 'utf8')
  console.log(text.split('\n').slice(0, 2).join('\n'))
  console.log('Full report: .local/vouchers-import-report.txt')
  if (args.includes('--apply')) {
    const env = args[args.indexOf('--env') + 1]
    if (env !== 'dev' && env !== 'prod') throw new Error('Use --env dev or --env prod')
    await apply(plan, env)
  } else {
    console.log('Dry run only: nothing was written.')
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
