import Link from '@/components/ui/AppLink'
import { withFrom } from '@/lib/nav/from'
import type { TreatmentWithType } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'
import { dateFormatter } from '@/lib/dates/formatter'

const day = (iso: string) => dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(iso))

/** The same client's other treatments, shown on a treatment card. Nothing is filtered out. */
export default function OtherTreatments({ treatments, source }: { treatments: TreatmentWithType[]; source: string }) {
  return (
    <section className="space-y-3 rounded-xl border border-gray-100 bg-white p-5">
      <h2 className="text-lg font-bold text-gray-900">טיפולים נוספים</h2>
      {treatments.length === 0 ? (
        <p className="text-sm text-gray-500">אין טיפולים נוספים</p>
      ) : (
        <ul className="divide-y divide-gray-100 text-sm">
          {treatments.map((t) => (
            <li key={t.id}>
              <Link href={withFrom(`/admin/clients/${t.client_id}/treatments/${t.id}`, source)} className="flex flex-wrap items-center justify-between gap-2 py-2 hover:bg-gray-50">
                <span className="text-gray-900">
                  {day(t.treatment_date)} · {t.treatment_types?.name ?? '—'}
                  {t.deleted_at && <span className="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">בארכיון</span>}
                </span>
                <span className="text-gray-600">{t.price !== null ? `₪${t.price}` : '—'} · {paymentLabel(t.payment_method)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
