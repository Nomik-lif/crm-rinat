import ClientForm from '@/components/clients/ClientForm'
import { emptyClientForm } from '@/lib/clients/validation'

export default function NewClientPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold text-gray-900">👥 לקוחה חדשה</h1>
      <ClientForm initial={emptyClientForm} />
    </div>
  )
}
