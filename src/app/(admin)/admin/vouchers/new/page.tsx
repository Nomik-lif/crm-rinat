import Link from '@/components/ui/AppLink'
import VoucherForm from '@/components/vouchers/VoucherForm'
import { listClients } from '@/lib/clients/queries'
import { listTreatmentTypes } from '@/lib/treatments/queries'
import { defaultExpiry } from '@/lib/vouchers/defaults'
import { nextVoucherNumber } from '@/lib/vouchers/queries'
import { jerusalemToday } from '@/lib/vouchers/status'
import { emptyVoucherForm } from '@/lib/vouchers/validation'

export default async function NewVoucherPage() {
  const [clients, types, number] = await Promise.all([listClients(), listTreatmentTypes(), nextVoucherNumber()])
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">🎟️ שובר חדש</h1>
        <Link href="/admin/vouchers" className="text-sm text-gray-600 hover:text-gray-900">חזרה לרשימה</Link>
      </div>
      <VoucherForm
        initial={{ ...emptyVoucherForm, voucher_number: number, expiry_date: defaultExpiry(jerusalemToday(new Date())) }}
        clients={clients}
        types={types.filter((t) => t.is_active).map((t) => ({ name: t.name, default_price: t.default_price }))}
      />
    </div>
  )
}
