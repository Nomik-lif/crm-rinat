import { notFound, redirect } from 'next/navigation'
import ClientForm from '@/components/clients/ClientForm'
import { getClient } from '@/lib/clients/queries'

export default async function EditClientPage({ params }: { params: { id: string } }) {
  const client = await getClient(params.id)
  if (!client) notFound()
  if (client.deleted_at) redirect(`/admin/clients/${client.id}`)

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-5 text-2xl font-bold text-gray-900">👥 עריכת {client.first_name} {client.last_name}</h1>
      <ClientForm
        id={client.id}
        imported={client.import_source !== null}
        initial={{
          first_name: client.first_name,
          last_name: client.last_name,
          gender: client.gender,
          phone: client.phone ?? '',
          email: client.email ?? '',
          birth_daymonth: client.birth_daymonth ?? '',
          birth_year: client.birth_year?.toString() ?? '',
          address: client.address ?? '',
          notes: client.notes ?? '',
          special_price: client.special_price?.toString() ?? '',
          alternative_names: client.alternative_names.join(', '),
          allow_marketing: client.allow_marketing,
          is_active: client.is_active,
        }}
      />
    </div>
  )
}
