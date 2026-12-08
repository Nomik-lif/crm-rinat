import Link from '@/components/ui/AppLink'
import VoucherList from '@/components/vouchers/VoucherList'
import { listVoucherRows } from '@/lib/vouchers/queries'

export default async function VouchersPage() {
  const rows = await listVoucherRows()
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">🎟️ שוברים</h1>
        <Link href="/admin/vouchers/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          שובר חדש
        </Link>
      </div>
      <VoucherList rows={rows} />
    </div>
  )
}
