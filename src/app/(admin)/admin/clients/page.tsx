import Link from '@/components/ui/AppLink'
import ClientList from '@/components/clients/ClientList'
import ExportButton from '@/components/ui/ExportButton'
import { exportClientRows } from '@/lib/actions/clients'
import { exportColumns } from '@/lib/clients/export'
import { lastTreatmentDates, listClients } from '@/lib/clients/queries'

export default async function ClientsPage() {
  const [clients, lastVisits] = await Promise.all([listClients(), lastTreatmentDates()])
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">👥 לקוחות</h1>
        <div className="flex items-center gap-2">
          <ExportButton load={exportClientRows} columns={exportColumns} sheetName="לקוחות" filePrefix="clients" />
          <Link href="/admin/clients/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            לקוחה חדשה
          </Link>
        </div>
      </div>
      <ClientList clients={clients} lastVisits={lastVisits} />
    </div>
  )
}
