import Link from '@/components/ui/AppLink'
import BarList from '@/components/dashboard/BarList'
import Kpi from '@/components/dashboard/Kpi'
import { day, money, monthName } from '@/lib/dashboard/format'
import { averagePrice, busiestTimes, newClientCounts, newVsReturning, paymentSplit, recentTreatments, voucherStats } from '@/lib/dashboard/insights'
import { loadDashClients, loadDashTreatments } from '@/lib/dashboard/queries'
import { incomeByMonth, treatmentsByType } from '@/lib/dashboard/summary'
import { listTreatmentTypes } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'
import { listVoucherRows } from '@/lib/vouchers/queries'

const RECENT = 5
const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת']

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4">
      <h2 className="mb-3 text-sm font-bold text-gray-900">{title}</h2>
      {children}
    </section>
  )
}

const change = (now: number | null, before: number | null) =>
  now === null || before === null ? 'אין נתון להשוואה' : `בחודש שעבר: ${before}`

/** Clinic figures and charts (formerly the data section of the control panel). */
export default async function ReportsPage() {
  const now = new Date()
  const [clients, vouchers, types] = await Promise.all([loadDashClients(), listVoucherRows(), listTreatmentTypes()])
  const treatments = await loadDashTreatments(clients)

  const income = incomeByMonth(treatments, now, 6)
  const byType = treatmentsByType(treatments, now)
  const typeName = (id: string | null) => types.find((t) => t.id === id)?.name ?? 'ללא סוג'
  const vstats = voucherStats(vouchers, now)
  const payments = paymentSplit(treatments, now)
  const times = busiestTimes(treatments)
  const avg = averagePrice(treatments, now)
  const newClients = newClientCounts(clients, now)
  const flow = newVsReturning(treatments, now)
  const recent = recentTreatments(treatments, RECENT)

  return (
    <div className="mx-auto max-w-7xl space-y-3">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">📈 דוחות</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="לקוחות חדשות החודש" value={String(newClients.thisMonth)} note={`בחודש שעבר: ${newClients.lastMonth}`} />
        <Kpi label="מחיר ממוצע לטיפול" value={avg.thisMonth === null ? '—' : money(avg.thisMonth)} note={change(avg.thisMonth, avg.lastMonth === null ? null : avg.lastMonth)} />
        <Kpi label="שוברים שהוזמנו החודש" value={String(vstats.issuedThisMonth)} href="/admin/vouchers" />
        <Kpi label="לקוחות חוזרות / חדשות החודש" value={`${flow.returning} / ${flow.fresh}`} note="ביקור ראשון מול חוזרות" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
        <Panel title="טיפולים החודש לפי סוג">
          <BarList shown={6} rows={byType.map((r) => ({ label: typeName(r.typeId), value: r.count }))} empty="עדיין אין טיפולים החודש" />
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
              {recent.map((t) => (
                <li key={t.id}>
                  <Link href={`/admin/clients/${t.client_id}/treatments/${t.id}`} className="flex justify-between gap-2 py-1.5 text-blue-700 hover:underline">
                    <span>{t.client_name}</span>
                    <span className="text-xs text-gray-500">{day(t.treatment_date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}
