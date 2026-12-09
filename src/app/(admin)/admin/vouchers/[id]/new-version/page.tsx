import Link from '@/components/ui/AppLink'
import { notFound, redirect } from 'next/navigation'
import VoucherForm from '@/components/vouchers/VoucherForm'
import { listClients } from '@/lib/clients/queries'
import { listTreatmentTypes } from '@/lib/treatments/queries'
import { getVoucher } from '@/lib/vouchers/queries'
import { jerusalemToday } from '@/lib/vouchers/status'
import type { VoucherFormValues } from '@/lib/vouchers/validation'

/** The update form starts as a copy of the latest version and the current status, with the number and order date fixed. */
export default async function NewVoucherVersionPage({ params }: { params: { id: string } }) {
  const [found, clients, types] = await Promise.all([getVoucher(params.id), listClients(), listTreatmentTypes()])
  if (!found) notFound()
  if (found.voucher.deleted_at) redirect(`/admin/vouchers/${params.id}`)
  const { voucher, versions } = found
  const latest = versions[0]
  const initial: VoucherFormValues = {
    voucher_number: voucher.voucher_number,
    date_ordered: voucher.date_ordered ?? '',
    receiver_name: latest?.receiver_name ?? '',
    receiver_client_id: latest?.receiver_client_id ?? '',
    payer_name: latest?.payer_name ?? '',
    payer_client_id: latest?.payer_client_id ?? '',
    voucher_type: latest?.voucher_type ?? '',
    treatment_type_id: latest?.treatment_type_id ?? '',
    amount: latest?.amount?.toString() ?? '',
    expiry_date: latest?.expiry_date ?? '',
    content: latest?.content ?? '',
    notes: latest?.notes ?? '',
    pdf_url: latest?.pdf_url ?? '',
    jpg_url: latest?.jpg_url ?? '',
    status: voucher.status,
    used_on: voucher.status === 'used' && voucher.used_at ? jerusalemToday(new Date(voucher.used_at)) : '',
  }
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">
          🎟️ עדכון שובר <span dir="ltr">{voucher.voucher_number}</span>
        </h1>
        <Link href={`/admin/vouchers/${voucher.id}`} className="text-sm text-gray-600 hover:text-gray-900">חזרה לשובר</Link>
      </div>
      <VoucherForm voucherId={voucher.id} initial={initial} clients={clients} types={types.filter((t) => t.is_active).map((t) => ({ name: t.name, default_price: t.default_price }))} />
    </div>
  )
}
