import Link from '@/components/ui/AppLink'
import ComingSoon from '@/components/admin/ComingSoon'
import ChatBox from '@/components/chat/ChatBox'
import { aboutItem } from '@/lib/chat/about'
import AlertCard, { type AlertItem } from '@/components/dashboard/AlertCard'
import BarList from '@/components/dashboard/BarList'
import { loadDashClients, loadDashTreatments } from '@/lib/dashboard/queries'
import {
  averagePrice, busiestTimes, lapsedClients, missingNotesThisWeek, newClientCounts, newVsReturning, overdueClients,
  paymentSplit, recentTreatments, voucherStats,
} from '@/lib/dashboard/insights'
import {
  birthdaysThisWeek, expiringVouchers, incomeByMonth, isTestClient, missingPhone, missingQuestionnaire, treatmentsByType,
} from '@/lib/dashboard/summary'
import { listTreatmentTypes } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'
import { listVoucherRows } from '@/lib/vouchers/queries'

const SHOWN = 5
const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

const money = (n: number) => `₪${n.toLocaleString('en-US')}`
const monthName = (key: string) =>
  new Intl.DateTimeFormat('he-IL', { timeZone: 'UTC', month: 'long' }).format(new Date(`${key}-01T00:00:00Z`))
const day = (iso: string) => new Intl.DateTimeFormat('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))

function Kpi({ label, value, href, note }: { label: string; value: string; href?: string; note?: string }) {
  const body = (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
      {note && <p className="mt-0.5 text-xs text-gray-400">{note}</p>}
    </div>
  )
  return href ? <Link href={href} className="block hover:opacity-80">{body}</Link> : body
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4">
      <h3 className="mb-3 text-sm font-bold text-gray-900">{title}</h3>
      {children}
    </section>
  )
}

const actionClass = 'rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50'
const change = (now: number | null, before: number | null) =>
  now === null || before === null ? 'אין נתון להשוואה' : `בחודש שעבר: ${before}`

/** The home screen: quick actions, key numbers, reminders with links, and analytics. */
export default async function DashboardPage({ searchParams }: { searchParams: { about?: string } }) {
  const now = new Date()
  const [clients, vouchers, types] = await Promise.all([loadDashClients(), listVoucherRows(), listTreatmentTypes()])
  const treatments = await loadDashTreatments(clients)

  const about = aboutItem(searchParams.about, { clients, treatments, vouchers })
  const live = clients.filter((c) => !c.deleted_at && !isTestClient(c))
  const income = incomeByMonth(treatments, now, 6)
  const byType = treatmentsByType(treatments, now)
  const typeName = (id: string | null) => types.find((t) => t.id === id)?.name ?? 'ללא סוג'
  const treatmentsThisMonth = byType.reduce((n, r) => n + r.count, 0)

  const exp = expiringVouchers(vouchers, now)
  const vstats = voucherStats(vouchers, now)
  const birthdays = birthdaysThisWeek(clients, now)
  const noQuestionnaire = missingQuestionnaire(clients)
  const noPhone = missingPhone(clients)
  const overdue = overdueClients(treatments, clients, now)
  const lapsed = lapsedClients(treatments, clients, now)
  const noNotes = missingNotesThisWeek(treatments, now)
  const payments = paymentSplit(treatments, now)
  const times = busiestTimes(treatments)
  const avg = averagePrice(treatments, now)
  const newClients = newClientCounts(clients, now)
  const flow = newVsReturning(treatments, now)
  const recent = recentTreatments(treatments, SHOWN)

  const clientItem = (c: { id: string; first_name: string; last_name: string }, detail?: string): AlertItem => ({
    key: c.id, href: `/admin/clients/${c.id}`, label: `${c.first_name} ${c.last_name}`, detail,
  })
  const voucherItem = (v: (typeof exp.within7)[number]): AlertItem => ({
    key: `${v.id}`, href: `/admin/vouchers/${v.id}`, label: `${v.voucher_number} · ${v.receiver_name ?? '—'}`, detail: `תוקף: ${day(v.expiry_date as string)}`,
  })
  const treatmentItem = (t: (typeof recent)[number]): AlertItem => ({
    key: t.id, href: `/admin/clients/${t.client_id}/treatments/${t.id}`, label: t.client_name, detail: day(t.treatment_date),
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📊 לוח בקרה</h1>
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

      {/* Keyed so that arriving from another card starts a fresh conversation */}
      <ChatBox key={searchParams.about ?? ''} about={about} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`הכנסות ${monthName(income[income.length - 1].month)}`} value={money(income[income.length - 1].income)} />
        <Kpi label="טיפולים החודש" value={String(treatmentsThisMonth)} href="/admin/treatments" />
        <Kpi label="לקוחות פעילות" value={String(live.length)} href="/admin/clients" />
        <Kpi label="שוברים פעילים" value={String(vstats.activeCount)} href="/admin/vouchers" note={`שווי ${money(vstats.activeValue)}`} />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold text-gray-900">תזכורות</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {/* Appointments need the calendar, which is a later version */}
          <ComingSoon label="תורים להיום ולמחר" className="min-h-16 bg-white" />
          <AlertCard
            title="שוברים לפני פקיעה"
            tone="red"
            count={exp.within30.length + exp.expired.length}
            items={exp.within30.slice(0, SHOWN).map(voucherItem)}
            allHref="/admin/vouchers"
            allLabel="לכל השוברים"
            footer={
              <p className="mt-2 text-[11px] text-gray-500 sm:text-xs">
                {exp.within7.length} בשבוע הקרוב · {exp.within30.length} בחודש הקרוב · {exp.expired.length} שפג תוקפם
              </p>
            }
          />
          <AlertCard
            title="מאחרות לביקור הבא"
            count={overdue.length}
            items={overdue.slice(0, SHOWN).map((o) => clientItem(o.client, `איחור ${o.daysLate} ימים`))}
            allHref="/admin/clients"
            allLabel="לכל הלקוחות"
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
            title="טיפולים ללא סיכום (השבוע)"
            count={noNotes.length}
            items={noNotes.slice(0, SHOWN).map(treatmentItem)}
            allHref="/admin/treatments"
            allLabel="לכל הטיפולים"
          />
          <AlertCard
            title="לא ביקרו 3-6 חודשים"
            count={lapsed.length}
            items={lapsed.slice(0, SHOWN).map((l) => clientItem(l.client, `${Math.round(l.daysSince / 30)} חודשים`))}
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
            title="חסר טלפון בכרטיס"
            count={noPhone.length}
            items={noPhone.slice(0, SHOWN).map((c) => clientItem(c))}
            allHref="/admin/clients"
            allLabel="לכל הלקוחות"
          />
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-bold text-gray-900">נתונים</h2>
        <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="לקוחות חדשות החודש" value={String(newClients.thisMonth)} note={`בחודש שעבר: ${newClients.lastMonth}`} />
          <Kpi label="מחיר ממוצע לטיפול" value={avg.thisMonth === null ? '—' : money(avg.thisMonth)} note={change(avg.thisMonth, avg.lastMonth === null ? null : avg.lastMonth)} />
          <Kpi label="שוברים שהוזמנו החודש" value={String(vstats.issuedThisMonth)} href="/admin/vouchers" />
          <Kpi label="לקוחות חוזרות / חדשות החודש" value={`${flow.returning} / ${flow.fresh}`} note="ביקור ראשון מול חוזרות" />
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          <Panel title="טיפולים החודש לפי סוג">
            <BarList rows={byType.slice(0, 6).map((r) => ({ label: typeName(r.typeId), value: r.count }))} empty="עדיין אין טיפולים החודש" />
          </Panel>
          <Panel title="הכנסות ב-6 החודשים האחרונים">
            <BarList rows={income.map((r) => ({ label: monthName(r.month), value: r.income }))} format={money} />
            <p className="mt-3 text-xs text-gray-400">לא כולל טיפולים ששולמו בשובר או בחבילה (שולמו בעת הרכישה).</p>
          </Panel>
          <Panel title="אמצעי תשלום החודש">
            <BarList rows={payments.map((p) => ({ label: paymentLabel(p.method), value: p.count }))} empty="עדיין אין טיפולים החודש" />
          </Panel>
          <Panel title="הימים העמוסים ביותר">
            <BarList rows={WEEKDAYS.map((label, i) => ({ label, value: times.weekdays[i] }))} />
          </Panel>
          <Panel title="השעות העמוסות ביותר">
            <BarList rows={times.topHours.map((h) => ({ label: `${String(h.hour).padStart(2, '0')}:00`, value: h.count }))} />
          </Panel>
          <Panel title="טיפולים אחרונים">
            {recent.length === 0 ? (
              <p className="text-sm text-gray-400">עדיין אין טיפולים</p>
            ) : (
              <ul className="divide-y divide-gray-100 text-sm">
                {recent.map((t) => {
                  const item = treatmentItem(t)
                  return (
                    <li key={item.key}>
                      <Link href={item.href} className="flex justify-between gap-2 py-1.5 text-blue-700 hover:underline">
                        <span>{item.label}</span>
                        <span className="text-xs text-gray-500">{item.detail}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* Receipts and invoices come with the finance version */}
      <ComingSoon label="קבלות וחשבוניות להנפקה" className="bg-white py-4" />
    </div>
  )
}
