import Link from 'next/link'
import { notFound } from 'next/navigation'
import ComingSoon from '@/components/admin/ComingSoon'
import ConfirmArchiveButtons from '@/components/clients/ConfirmArchiveButtons'
import TreatmentHistory from '@/components/treatments/TreatmentHistory'
import ClientVouchers from '@/components/vouchers/ClientVouchers'
import { formatDate, genderLabels, inactiveLabel } from '@/lib/clients/labels'
import { getClient } from '@/lib/clients/queries'
import { listTreatments } from '@/lib/treatments/queries'
import { addBlockReason } from '@/lib/treatments/rules'
import { listVouchersForClient } from '@/lib/vouchers/queries'

function Field({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="whitespace-pre-wrap text-sm text-gray-900">{value ?? '—'}</dd>
    </div>
  )
}

export default async function ClientCardPage({ params }: { params: { id: string } }) {
  const client = await getClient(params.id)
  if (!client) notFound()

  const [treatments, vouchers] = await Promise.all([listTreatments(client.id), listVouchersForClient(client.id)])
  const archived = client.deleted_at !== null
  const blocked = addBlockReason(client)
  const birthday = [client.birth_daymonth, client.birth_year].filter(Boolean).join('/') || null
  const consent = client.allow_marketing
    ? `אישרה${client.marketing_consent_at ? ` בתאריך ${formatDate(client.marketing_consent_at)}` : ''}`
    : client.marketing_revoked_at
      ? `ביטלה בתאריך ${formatDate(client.marketing_revoked_at)}`
      : 'לא אישרה'

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/clients" className="text-sm text-blue-600">→ חזרה לרשימה</Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold text-gray-900">{client.first_name} {client.last_name}</h1>
          <span className="text-sm text-gray-400">#{client.client_number}</span>
          {!client.is_active && <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs">{inactiveLabel(client.gender)}</span>}
          {archived && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">בארכיון</span>}
          {!client.phone && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">חסר טלפון</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Printing the card is a later-version feature */}
          <ComingSoon label="הדפסה" className="gap-3" />
          {!archived && (
            <Link href={`/admin/clients/${client.id}/edit`} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
              עריכה
            </Link>
          )}
          <ConfirmArchiveButtons id={client.id} archived={archived} />
        </div>
      </div>

      <dl className="grid gap-4 rounded-xl border border-gray-100 bg-white p-5 sm:grid-cols-2">
        <Field label="טלפון" value={client.phone} />
        <Field label="דוא״ל" value={client.email} />
        <Field label="מגדר" value={genderLabels[client.gender] ?? client.gender} />
        <Field label="תאריך לידה" value={birthday} />
        <Field label="כתובת" value={client.address} />
        <Field label="מחיר אישי (₪)" value={client.special_price} />
        <Field label="דיוור שיווקי" value={consent} />
        <Field label="הערות" value={client.notes} />
        <Field label="נוצר" value={formatDate(client.created_at)} />
        <Field label="עודכן" value={client.updated_at ? formatDate(client.updated_at) : null} />
        {client.deleted_at && <Field label="הועברה לארכיון" value={formatDate(client.deleted_at)} />}
        {archived && <Field label="סיבת ההעברה" value={client.deletion_reason} />}
      </dl>

      <section className="space-y-3 rounded-xl border border-gray-100 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900">היסטוריית טיפולים</h2>
          {!blocked && (
            <Link href={`/admin/clients/${client.id}/treatments/new`} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
              טיפול חדש
            </Link>
          )}
          {blocked && !archived && (
            // The visible text covers phones, which have no hover
            <span title={blocked} className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{blocked}</span>
              <button type="button" disabled className="cursor-not-allowed rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-500">
                טיפול חדש
              </button>
            </span>
          )}
        </div>
        <TreatmentHistory treatments={treatments} readOnly={archived} />
      </section>

      <ClientVouchers rows={vouchers} />

      <div className="grid gap-3 sm:grid-cols-2">
        {['ביקור צפוי הבא (תחזית)', 'מקור הפנייה', 'טלפון נוסף', 'תמונת פרופיל', 'לקוחות מקושרות', 'שאלון רפואי', 'תורים', 'חבילות טיפולים'].map((label) => (
          <ComingSoon key={label} label={label} className="bg-white py-4" />
        ))}
      </div>
    </div>
  )
}
