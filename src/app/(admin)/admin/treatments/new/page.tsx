import Link from '@/components/ui/AppLink'
import ClientPicker from '@/components/treatments/ClientPicker'
import { listClients } from '@/lib/clients/queries'

export default async function NewTreatmentPickerPage() {
  const clients = await listClients()
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">💆 טיפול חדש: בחירת לקוחה</h1>
        <Link href="/admin/treatments" className="text-sm text-gray-600 hover:text-gray-900">ביטול</Link>
      </div>
      <ClientPicker clients={clients} />
    </div>
  )
}
