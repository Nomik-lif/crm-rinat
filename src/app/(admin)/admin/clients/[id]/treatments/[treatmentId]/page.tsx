import ClientPhoto from '@/components/clients/photo/ClientPhoto'
import Link from '@/components/ui/AppLink'
import { notFound } from 'next/navigation'
import ComingSoon from '@/components/admin/ComingSoon'
import { ExpandableField } from '@/components/ui/ExpandableText'
import OtherTreatments from '@/components/treatments/OtherTreatments'
import EditButton from '@/components/ui/EditButton'
import ArchiveTreatmentButtons from '@/components/treatments/ArchiveTreatmentButtons'
import ChatBox from '@/components/chat/ChatBox'
import BackToSource from '@/components/nav/BackToSource'
import { aboutItem } from '@/lib/chat/about'
import { cardChatHref, withFrom } from '@/lib/nav/from'
import { getClient } from '@/lib/clients/queries'
import { getTreatment, listTreatments, listTreatmentTypes } from '@/lib/treatments/queries'
import { paymentLabel } from '@/lib/treatments/rules'
import { getVoucherRow } from '@/lib/vouchers/queries'
import { dateFormatter } from '@/lib/dates/formatter'

const notesLabel = 'סיכום והערות:'

const when =(iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

/** Read-only treatment card; edit and archive buttons appear only while the client is not archived. */
export default async function TreatmentCardPage({ params, searchParams }: { params: { id: string; treatmentId: string }; searchParams: { from?: string; chat?: string } }) {
  const [client, treatment] = await Promise.all([getClient(params.id), getTreatment(params.id, params.treatmentId)])
  if (!client || !treatment) notFound()

  const [types, voucher, history] = await Promise.all([
    listTreatmentTypes(),
    treatment.voucher_id ? getVoucherRow(treatment.voucher_id) : null,
    listTreatments(client.id),
  ])
  const typeName = types.find((t) => t.id === treatment.treatment_type_id)?.name ?? '—'
  const archived = treatment.deleted_at !== null
  const clientArchived = client.deleted_at !== null
  const here = `/admin/clients/${client.id}/treatments/${treatment.id}`
  const clientHref = `/admin/clients/${client.id}`
  const chatOpen = !archived && !clientArchived && searchParams.chat === '1'
  const about = aboutItem(`treatment:${treatment.id}`, { clients: [client], treatments: [treatment], vouchers: [] })

  const details: [string, string][] = [
    ['סוג טיפול', typeName],
    ['תאריך ושעה', when(treatment.treatment_date)],
    ['אורך (דקות)', treatment.duration_minutes?.toString() ?? '—'],
    ['מחיר (₪)', treatment.price?.toString() ?? '—'],
    ['אמצעי תשלום', paymentLabel(treatment.payment_method)],
    ['שילם/ה מישהו אחר', treatment.payer_name ?? '—'],
    [notesLabel, treatment.notes ?? '—'],
    ['נוצר', when(treatment.created_at)],
    ['עודכן', treatment.updated_at ? when(treatment.updated_at) : '—'],
    ...(archived
      ? ([
          ['הועבר לארכיון', when(treatment.deleted_at as string)],
          ['סיבת ההעברה', treatment.deletion_reason ?? '—'],
        ] as [string, string][])
      : []),
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap gap-4 text-sm">
        <Link href={clientHref} className="text-blue-600">→ חזרה לכרטיס הלקוחה</Link>
        <BackToSource from={searchParams.from} skip={[here, clientHref]} />
        <Link href="/admin/treatments" className="text-blue-600">לכל הטיפולים</Link>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* In RTL the picture, coming after the name, sits to its left */}
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">
            💆 טיפול:{' '}
            <Link href={withFrom(clientHref, here)} className="text-blue-600 hover:underline">
              {client.first_name} {client.last_name}
            </Link>
            {archived && <span className="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-normal text-red-700">בארכיון</span>}
          </h1>
          <ClientPhoto clientId={client.id} token={client.photo_token} name={`${client.first_name} ${client.last_name}`} className="h-12 w-12" />
        </div>
        {!clientArchived && (
          <div className="flex gap-2">
            {!archived && <Link href={cardChatHref(here, searchParams.from, chatOpen)} className={`rounded-lg border px-3 py-2 text-sm hover:bg-gray-50 ${chatOpen ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white'}`} title={about?.tooltip} aria-label={about?.tooltip} aria-expanded={chatOpen}>❓</Link>}
            {!archived && (
              <EditButton href={`/admin/clients/${client.id}/treatments/${treatment.id}/edit`} />
            )}
            <ArchiveTreatmentButtons clientId={client.id} id={treatment.id} archived={archived} />
          </div>
        )}
      </div>

      {chatOpen && about && <ChatBox about={about} title={`שאלות על ${about.label}`} source={here} />}

      <dl className="grid gap-4 rounded-xl border border-gray-100 bg-white p-5 sm:grid-cols-2">
        {details.map(([label, value]) =>
          // The long-text summary takes the full width so paragraphs stay readable
          label === notesLabel ? (
            <ExpandableField key={label} label={label} text={treatment.notes} className="sm:col-span-2" />
          ) : (
            <div key={label}>
              <dt className="text-xs text-gray-500">{label}</dt>
              <dd className="whitespace-pre-wrap text-sm text-gray-900">{value}</dd>
            </div>
          ),
        )}
      </dl>

      {voucher && (
        <p className="rounded-xl border border-gray-100 bg-white p-5 text-sm text-gray-900">
          שולם בשובר <Link href={withFrom(`/admin/vouchers/${voucher.id}`, here)} dir="ltr" className="text-blue-600 underline">{voucher.voucher_number}</Link>
        </p>
      )}

      <OtherTreatments treatments={history.filter((t) => t.id !== treatment.id)} source={here} />

      <div className="grid gap-2 sm:grid-cols-2">
        <ComingSoon label="חבילת טיפולים" />
        <ComingSoon label="תשלום וקבלה" />
      </div>
    </div>
  )
}
