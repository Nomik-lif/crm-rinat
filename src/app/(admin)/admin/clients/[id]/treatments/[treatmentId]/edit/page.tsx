import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import ArchiveTreatmentButtons from '@/components/treatments/ArchiveTreatmentButtons'
import TreatmentForm from '@/components/treatments/TreatmentForm'
import { formatDate } from '@/lib/clients/labels'
import { getClient } from '@/lib/clients/queries'
import { getTreatment, listTreatmentTypes } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'
import { toLocalInput } from '@/lib/treatments/time'

export default async function EditTreatmentPage({ params }: { params: { id: string; treatmentId: string } }) {
  const [client, treatment] = await Promise.all([getClient(params.id), getTreatment(params.id, params.treatmentId)])
  if (!client || !treatment) notFound()
  if (client.deleted_at) redirect(`/admin/clients/${client.id}`)

  const allTypes = await listTreatmentTypes()
  // A switched-off type stays selectable on a treatment that already uses it
  const types = allTypes.filter((t) => t.is_active || t.id === treatment.treatment_type_id)
  const typeName = allTypes.find((t) => t.id === treatment.treatment_type_id)?.name ?? '—'
  const archived = treatment.deleted_at !== null
  const local = toLocalInput(new Date(treatment.treatment_date))

  const details: [string, string][] = [
    ['סוג טיפול', typeName],
    ['תאריך ושעה', `${formatDate(treatment.treatment_date)} ${local.slice(11)}`],
    ['אורך (דקות)', treatment.duration_minutes?.toString() ?? '—'],
    ['מחיר (₪)', treatment.price?.toString() ?? '—'],
    ['אמצעי תשלום', paymentLabel(treatment.payment_method)],
    ['שילם/ה מישהו אחר', treatment.payer_name ?? '—'],
    ['הערות', treatment.notes ?? '—'],
    ['הועבר לארכיון', treatment.deleted_at ? formatDate(treatment.deleted_at) : '—'],
    ['סיבת ההעברה', treatment.deletion_reason ?? '—'],
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/admin/clients/${client.id}`} className="text-sm text-blue-600">→ חזרה לכרטיס</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">טיפול: {client.first_name} {client.last_name}</h1>
        <ArchiveTreatmentButtons clientId={client.id} id={treatment.id} archived={archived} />
      </div>
      {archived ? (
        <dl className="grid gap-4 rounded-xl border border-gray-100 bg-white p-5 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-gray-500">{label}</dt>
              <dd className="whitespace-pre-wrap text-sm text-gray-900">{value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <TreatmentForm
          clientId={client.id}
          treatmentId={treatment.id}
          types={types}
          specialPrice={client.special_price}
          locked={treatment.is_locked}
          initial={{
            treatment_type_id: treatment.treatment_type_id ?? '',
            date: local,
            duration_minutes: treatment.duration_minutes?.toString() ?? '',
            price: treatment.price?.toString() ?? '',
            payment_method: treatment.payment_method ?? 'pending',
            payer_name: treatment.payer_name ?? '',
            notes: treatment.notes ?? '',
          }}
        />
      )}
    </div>
  )
}
