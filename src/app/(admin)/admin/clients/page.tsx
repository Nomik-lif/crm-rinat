import Link from 'next/link'
import ClientList from '@/components/clients/ClientList'
import { listClients } from '@/lib/clients/queries'

export default async function ClientsPage() {
  const clients = await listClients()
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">👥 לקוחות</h1>
        <Link href="/admin/clients/new" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
          לקוחה חדשה
        </Link>
      </div>
      <ClientList clients={clients} />
    </div>
  )
}
