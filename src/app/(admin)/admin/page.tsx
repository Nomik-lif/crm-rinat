import Link from 'next/link'
import AlertCard, { type AlertItem } from '@/components/dashboard/AlertCard'
import BarList from '@/components/dashboard/BarList'
import { loadDashClients, loadDashTreatments } from '@/lib/dashboard/queries'
import {
  birthdaysThisWeek, expiringVouchers, incomeByMonth, isTestClient, missingPhone, missingQuestionnaire, treatmentsByType,
} from '@/lib/dashboard/summary'
import { listTreatmentTypes } from '@/lib/treatments/queries'
import { effectiveStatus } from '@/lib/vouchers/status'
import { listVoucherRows } from '@/lib/vouchers/queries'

const SHOWN = 5

const money = (n: number) => `₪${n.toLocaleString('en-US')}`
const monthName = (key: string) =>
  new Intl.DateTimeFormat('he-IL', { timeZone: 'UTC', month: 'long' }).format(new Date(`${key}-01T00:00:00Z`))
const day = (iso: string) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))

function Kpi({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  )
  return href ? <Link href={href} className="block hover:opacity-80">{body}</Link> : body
}

const actionClass = 'rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50'

/** The home screen: quick actions, key numbers, reminders with links, and simple analytics. */
export default async function DashboardPage() {
  const now = new Date()
  const [clients, vouchers, types] = await Promise.all([loadDashClients(), listVoucherRows(), listTreatmentTypes()])
  const treatments = await loadDashTreatments(clients, now)

  const live = clients.filter((c) => !c.deleted_at && c.is_active && !isTestClient(c))
  const income = incomeByMonth(treatments, now, 6)
  const byType = treatmentsByType(treatments, now)
  const typeName = (id: string | null) => types.find((t) => t.id === id)?.name ?? 'ללא סוג'
  const treatmentsThisMonth = byType.reduce((n, r) => n + r.count, 0)

  const exp = expiringVouchers(vouchers, now)
  const latest = new Map<string, number>()
  for (const v of vouchers) latest.set(v.id, Math.max(latest.get(v.id) ?? 0, v.version))
  const activeVouchers = vouchers.filter(
    (v) => v.version === latest.get(v.id) && !v.deleted_at && effectiveStatus(v.status, v.expiry_date, now) === 'new',
  ).length

  const birthdays = birthdaysThisWeek(clients, now)
  const noQuestionnaire = missingQuestionnaire(clients)
  const noPhone = missingPhone(clients)
  const hasReminders = exp.within30.length + exp.expired.length + birthdays.length + noQuestionnaire.length + noPhone.length > 0

  const clientItem = (c: { id: string; first_name: string; last_name: string }, detail?: string): AlertItem => ({
    key: c.id, href: `/admin/clients/${c.id}`, label: `${c.first_name} ${c.last_name}`, detail,
  })
  const voucherItem = (v: (typeof exp.within7)[number]): AlertItem => ({
    key: `${v.id}`, href: `/admin/vouchers/${v.id}`, label: `${v.voucher_number} · ${v.receiver_name ?? '—'}`, detail: `תוקף: ${day(v.expiry_date as string)}`,
  })

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">לוח בקרה</h1>
          <p className="text-sm text-gray-500">
            ברוכה הבאה, רינת · {new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'full' }).format(now)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/clients/new" className={actionClass}>+ לקוחה חדשה</Link>
          <Link href="/admin/treatments/new" className={actionClass}>+ טיפול חדש</Link>
          <Link href="/admin/vouchers/new" className={actionClass}>+ שובר חדש</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label={`הכנסות ${monthName(income[income.length - 1].month)}`} value={money(income[income.length - 1].income)} />
        <Kpi label="טיפולים החודש" value={String(treatmentsThisMonth)} href="/admin/treatments" />
        <Kpi label="לקוחות פעילות" value={String(live.length)} href="/admin/clients" />
        <Kpi label="שוברים פעילים" value={String(activeVouchers)} href="/admin/vouchers" />
      </div>

      {/* Reminders with nothing to do are hidden; the heading goes too when all four are empty */}
      <div className={hasReminders ? undefined : 'hidden'}>
        <h2 className="mb-3 text-lg font-bold text-gray-900">תזכורות</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <AlertCard
            title="שוברים שתוקפם מסתיים בקרוב"
            tone="red"
            count={exp.within30.length + exp.expired.length}
            items={exp.within30.slice(0, SHOWN).map(voucherItem)}
            allHref="/admin/vouchers"
            allLabel="לכל השוברים"
            footer={
              <p className="mt-2 text-xs text-gray-500">
                {exp.within7.length} בשבוע הקרוב · {exp.within30.length} בחודש הקרוב · {exp.expired.length} שפג תוקפם
              </p>
            }
          />
          <AlertCard
            title="ימי הולדת השבוע"
            tone="blue"
            count={birthdays.length}
            items={birthdays.slice(0, SHOWN).map((c) => clientItem(c, c.birth_daymonth ?? undefined))}
            allHref="/admin/clients"
            allLabel="לכל הלקוחות"
          />
          <AlertCard
            title="חסר שאלון רפואי"
            count={noQuestionnaire.length}
            items={noQuestionnaire.slice(0, SHOWN).map((c) => clientItem(c))}
            allHref="/admin/clients"
            allLabel="לכל הלקוחות"
          />
          <AlertCard
            title="כרטיס לקוחה לא שלם (חסר טלפון)"
            count={noPhone.length}
            items={noPhone.slice(0, SHOWN).map((c) => clientItem(c))}
            allHref="/admin/clients"
            allLabel="לכל הלקוחות"
          />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold text-gray-900">נתונים</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <section className="rounded-xl border border-gray-100 bg-white p-4">
            <h3 className="mb-3 text-sm font-bold text-gray-900">טיפולים החודש לפי סוג</h3>
            <BarList rows={byType.slice(0, 6).map((r) => ({ label: typeName(r.typeId), value: r.count }))} empty="עדיין אין טיפולים החודש" />
          </section>
          <section className="rounded-xl border border-gray-100 bg-white p-4">
            <h3 className="mb-3 text-sm font-bold text-gray-900">הכנסות ב-6 החודשים האחרונים</h3>
            <BarList rows={income.map((r) => ({ label: monthName(r.month), value: r.income }))} format={money} />
            <p className="mt-3 text-xs text-gray-400">לא כולל טיפולים ששולמו בשובר או בחבילה (שולמו בעת הרכישה).</p>
          </section>
        </div>
      </div>
    </div>
  )
}
