import Link from '@/components/ui/AppLink'
import { notFound, redirect } from 'next/navigation'
import ArchiveTreatmentButtons from '@/components/treatments/ArchiveTreatmentButtons'
import TreatmentForm from '@/components/treatments/TreatmentForm'
import { getClient } from '@/lib/clients/queries'
import { getTreatment, listTreatmentTypes } from '@/lib/treatments/queries'
import { toLocalInput } from '@/lib/treatments/time'
import { getVoucherRow, listVoucherRows } from '@/lib/vouchers/queries'

export default async function EditTreatmentPage({ params }: { params: { id: string; treatmentId: string } }) {
  const [client, treatment] = await Promise.all([getClient(params.id), getTreatment(params.id, params.treatmentId)])
  if (!client || !treatment) notFound()
  if (client.deleted_at) redirect(`/admin/clients/${client.id}`)
  // Archived treatments are read-only: the card shows them and offers restore
  if (treatment.deleted_at) redirect(`/admin/clients/${client.id}/treatments/${treatment.id}`)

  const [allTypes, vouchers, linked] = await Promise.all([
    listTreatmentTypes(),
    listVoucherRows(),
    treatment.voucher_id ? getVoucherRow(treatment.voucher_id) : null,
  ])
  // A switched-off type stays selectable on a treatment that already uses it
  const types = allTypes.filter((t) => t.is_active || t.id === treatment.treatment_type_id)
  const local = toLocalInput(new Date(treatment.treatment_date))

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={`/admin/clients/${client.id}/treatments/${treatment.id}`} className="text-sm text-blue-600">→ חזרה לכרטיס הטיפול</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">💆 עריכת טיפול: {client.first_name} {client.last_name}</h1>
        <ArchiveTreatmentButtons clientId={client.id} id={treatment.id} archived={false} />
      </div>
      <TreatmentForm
        clientId={client.id}
        treatmentId={treatment.id}
        types={types}
        specialPrice={client.special_price}
        locked={treatment.is_locked}
        vouchers={vouchers}
        imported={treatment.import_source !== null}
        linkedVoucher={linked ? { id: linked.id, number: linked.voucher_number } : null}
        initial={{
          treatment_type_id: treatment.treatment_type_id ?? '',
          date: local,
          duration_minutes: treatment.duration_minutes?.toString() ?? '',
          price: treatment.price?.toString() ?? '',
          // An imported treatment with no method was paid, we just don't know how: not "pending"
          payment_method: treatment.payment_method ?? (treatment.import_source ? '' : 'pending'),
          payer_name: treatment.payer_name ?? '',
          notes: treatment.notes ?? '',
          voucher_id: '',
        }}
      />
    </div>
  )
}
