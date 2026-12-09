import Link from '@/components/ui/AppLink'
import ComingSoon from '@/components/admin/ComingSoon'
import ChatBox from '@/components/chat/ChatBox'
import AlertCard, { type AlertItem } from '@/components/dashboard/AlertCard'
import Kpi from '@/components/dashboard/Kpi'
import { day, money, monthName } from '@/lib/dashboard/format'
import { loadDashClients, loadDashTreatments } from '@/lib/dashboard/queries'
import { lapsedClients, missingNotesThisWeek, returningClients, voucherStats } from '@/lib/dashboard/insights'
import {
  birthdaysThisWeek, expiringVouchers, incomeByMonth, isTestClient, missingPhone, missingQuestionnaire, treatmentsByType,
} from '@/lib/dashboard/summary'
import { listVoucherRows } from '@/lib/vouchers/queries'
import { dateFormatter } from '@/lib/dates/formatter'

const actionClass = 'rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700'

/** The home screen: quick actions, key numbers and reminders with links. Analytics are on the reports page. */
export default async function DashboardPage() {
  const now = new Date()
  const [clients, vouchers] = await Promise.all([loadDashClients(), listVoucherRows()])
  const treatments = await loadDashTreatments(clients)

  const live = clients.filter((c) => !c.deleted_at && !isTestClient(c))
  const [income] = incomeByMonth(treatments, now, 1)
  const treatmentsThisMonth = treatmentsByType(treatments, now).reduce((n, r) => n + r.count, 0)

  const exp = expiringVouchers(vouchers, now)
  const vstats = voucherStats(vouchers, now)
  const birthdays = birthdaysThisWeek(clients, now)
  const noQuestionnaire = missingQuestionnaire(clients)
  const noPhone = missingPhone(clients)
  const returning = returningClients(treatments, clients, now)
  const lapsed = lapsedClients(treatments, clients, now)
  const noNotes = missingNotesThisWeek(treatments, now)
  const clientItem = (c: { id: string; first_name: string; last_name: string }, detail?: string): AlertItem => ({
    key: c.id, href: `/admin/clients/${c.id}`, label: `${c.first_name} ${c.last_name}`, detail,
  })
  const voucherItem = (v: (typeof exp.within7)[number]): AlertItem => ({
    key: `${v.id}`, href: `/admin/vouchers/${v.id}`, label: `${v.voucher_number} · ${v.receiver_name ?? '—'}`, detail: `תוקף: ${day(v.expiry_date as string)}`,
  })
  const returningItems = returning.map((r) =>
    clientItem(r.client, r.daysLate > 0 ? `לפני ${r.daysLate} ימים` : r.daysLate === 0 ? 'צפויה היום' : `צפויה בעוד ${-r.daysLate} ימים`))
  const treatmentItem = (t: (typeof noNotes)[number]): AlertItem => ({
    key: t.id, href: `/admin/clients/${t.client_id}/treatments/${t.id}`, label: t.client_name, detail: day(t.treatment_date),
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">📊 לוח בקרה</h1>
          <p className="text-sm text-gray-500">
            ברוכה הבאה, רינת · {dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'full' }).format(now)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/clients/new" className={actionClass}>+ לקוחה חדשה</Link>
          <Link href="/admin/treatments/new" className={actionClass}>+ טיפול חדש</Link>
          <Link href="/admin/vouchers/new" className={actionClass}>+ שובר חדש</Link>
        </div>
      </div>

      <ChatBox />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`הכנסות ${monthName(income.month)}`} value={money(income.income)} />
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
            items={[...exp.within30, ...exp.expired].map(voucherItem)}
            footer={
              <p className="mt-2 text-[11px] text-gray-500 sm:text-xs">
                {exp.within7.length} בשבוע הקרוב · {exp.within30.length} בחודש הקרוב · {exp.expired.length} שפג תוקפם
              </p>
            }
          />
          <AlertCard
            title="💡 צפויות לחזור"
            count={returning.length}
            items={returningItems}
          />
          <AlertCard
            title="ימי הולדת השבוע"
            tone="blue"
            count={birthdays.length}
            items={birthdays.map((c) => clientItem(c, c.birth_daymonth ?? undefined))}
          />
          <AlertCard
            title="טיפולים ללא סיכום (השבוע)"
            count={noNotes.length}
            items={noNotes.map(treatmentItem)}
          />
          <AlertCard
            title="לא ביקרו 3-6 חודשים"
            count={lapsed.length}
            items={lapsed.map((l) => clientItem(l.client, `${Math.round(l.daysSince / 30)} חודשים`))}
          />
          <AlertCard
            title="חסר שאלון רפואי"
            count={noQuestionnaire.length}
            items={noQuestionnaire.map((c) => clientItem(c))}
          />
          <AlertCard
            title="חסר טלפון בכרטיס"
            count={noPhone.length}
            items={noPhone.map((c) => clientItem(c))}
          />
        </div>
      </div>

      {/* Receipts and invoices come with the finance version */}
      <ComingSoon label="קבלות וחשבוניות להנפקה" className="bg-white py-4" />
    </div>
  )
}
