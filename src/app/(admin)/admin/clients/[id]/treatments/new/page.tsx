import { notFound, redirect } from 'next/navigation'
import TreatmentForm from '@/components/treatments/TreatmentForm'
import { getClient } from '@/lib/clients/queries'
import { listTreatmentTypes } from '@/lib/treatments/queries'
import { addBlockReason } from '@/lib/treatments/rules'
import { toLocalInput } from '@/lib/treatments/time'
import { listVoucherRows } from '@/lib/vouchers/queries'

export default async function NewTreatmentPage({ params }: { params: { id: string } }) {
  const client = await getClient(params.id)
  if (!client) notFound()
  if (addBlockReason(client)) redirect(`/admin/clients/${client.id}`)
  const [allTypes, vouchers] = await Promise.all([listTreatmentTypes(), listVoucherRows()])
  const types = allTypes.filter((t) => t.is_active)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold text-gray-900">💆 טיפול חדש: {client.first_name} {client.last_name}</h1>
      <TreatmentForm
        clientId={client.id}
        types={types}
        specialPrice={client.special_price}
        vouchers={vouchers}
        initial={{
          treatment_type_id: '',
          date: toLocalInput(new Date()),
          duration_minutes: '',
          price: client.special_price?.toString() ?? '',
          payment_method: 'pending',
          payer_name: '',
          notes: '',
          voucher_id: '',
        }}
      />
    </div>
  )
}
