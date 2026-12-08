import Link from '@/components/ui/AppLink'
import { notFound } from 'next/navigation'
import ComingSoon from '@/components/admin/ComingSoon'
import ConfirmArchiveButtons from '@/components/clients/ConfirmArchiveButtons'
import { ExpandableField } from '@/components/ui/ExpandableText'
import TreatmentHistory from '@/components/treatments/TreatmentHistory'
import EditButton from '@/components/ui/EditButton'
import ClientVouchers from '@/components/vouchers/ClientVouchers'
import { formatDate, genderColors, genderLabels } from '@/lib/clients/labels'
import { mailHref, telHref, whatsappHref } from '@/lib/clients/contact'
import ChatBox from '@/components/chat/ChatBox'
import BackToSource from '@/components/nav/BackToSource'
import { aboutItem } from '@/lib/chat/about'
import { cardChatHref, withFrom } from '@/lib/nav/from'
import { getClient, listClients } from '@/lib/clients/queries'
import { listTreatments } from '@/lib/treatments/queries'
import { addBlockReason } from '@/lib/treatments/rules'
import { forecastNextVisit } from '@/lib/dashboard/insights'
import { clientVouchers } from '@/lib/vouchers/client-list'
import { listLinkedVouchers } from '@/lib/vouchers/queries'
import { jerusalemToday } from '@/lib/vouchers/status'

function Field({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="whitespace-pre-wrap text-sm text-gray-900">{value ?? '—'}</dd>
    </div>
  )
}

const iconClass = 'inline-flex h-7 w-7 items-center justify-center rounded-full'

/** The phone number with call and WhatsApp icons (WhatsApp only for mobile numbers). */
function PhoneValue({ phone }: { phone: string | null }) {
  const tel = telHref(phone)
  if (!tel) return null
  const wa = whatsappHref(phone)
  return (
    <span className="flex items-center gap-2">
      <span dir="ltr">{phone}</span>
      <a href={tel} title="התקשרות" aria-label="התקשרות" className={`${iconClass} bg-blue-50 text-blue-700 hover:bg-blue-100`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" />
        </svg>
      </a>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" title="וואטסאפ" aria-label="וואטסאפ" className={`${iconClass} bg-green-50 text-green-700 hover:bg-green-100`}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-3.2 12.6c-.3.8-1.5 1.4-2.1 1.5-.5.1-1.2.1-3.7-.9-3.1-1.3-5-4.4-5.2-4.6-.1-.2-1.2-1.6-1.2-3s.8-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.3.3c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.2.3-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.9-.2 1.7z" />
          </svg>
        </a>
      )}
    </span>
  )
}

export default async function ClientCardPage({ params, searchParams }: { params: { id: string }; searchParams: { from?: string; chat?: string } }) {
  const client = await getClient(params.id)
  if (!client) notFound()

  const [treatments, allVouchers, allClients] = await Promise.all([listTreatments(client.id), listLinkedVouchers(), listClients()])
  const vouchers = clientVouchers(allVouchers, client.id, allClients)
  // Two treatments on one day are one visit; two visits are enough for a first estimate
  const visitDays = Array.from(new Set(treatments.filter((t) => !t.deleted_at).map((t) => jerusalemToday(new Date(t.treatment_date)))))
  const forecast = forecastNextVisit(visitDays, 2)
  const today = jerusalemToday(new Date())
  const lateDays = forecast ? Math.round((Date.parse(today) - Date.parse(forecast.expected)) / 86_400_000) : 0
  const archived = client.deleted_at !== null
  const here = `/admin/clients/${client.id}`
  const chatOpen = !archived && searchParams.chat === '1'
  const about = aboutItem(`client:${client.id}`, { clients: [client], treatments: [], vouchers: [] })
  const blocked = addBlockReason(client)
  const birthday = [client.birth_daymonth, client.birth_year].filter(Boolean).join('/') || null
  const consent = client.allow_marketing
    ? `אישרה${client.marketing_consent_at ? ` בתאריך ${formatDate(client.marketing_consent_at)}` : ''}`
    : client.marketing_revoked_at
      ? `ביטלה בתאריך ${formatDate(client.marketing_revoked_at)}`
      : 'לא אישרה'

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap gap-4">
        <Link href="/admin/clients" className="text-sm text-blue-600">→ חזרה לרשימה</Link>
        <BackToSource from={searchParams.from} skip={[here]} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Profile pictures are a later-version feature; this is where one will sit */}
          <span
            title="תמונת פרופיל — בקרוב"
            aria-label="תמונת פרופיל (בקרוב)"
            aria-disabled="true"
            className="flex h-14 w-14 shrink-0 cursor-not-allowed select-none items-center justify-center rounded-full border border-dashed border-gray-300 text-gray-300"
          >
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden="true">
              <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z" />
            </svg>
          </span>
          <h1 className="text-2xl font-bold text-gray-900">{client.first_name} {client.last_name}</h1>
          <span className="text-sm text-gray-400">#{client.client_number}</span>
          {archived && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs text-red-700">בארכיון</span>}
          {client.import_source && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">יובאה</span>}
          {!client.phone && !client.phone2 && !client.import_source && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">חסר טלפון</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Printing the card is a later-version feature */}
          <span
            title="הדפסה — בקרוב"
            aria-label="הדפסה (בקרוב)"
            aria-disabled="true"
            className="flex h-10 w-10 cursor-not-allowed select-none items-center justify-center rounded-lg border border-dashed border-gray-300 text-gray-300"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path d="M19 8H5a3 3 0 0 0-3 3v6h4v4h12v-4h4v-6a3 3 0 0 0-3-3zm-3 11H8v-5h8v5zm3-7a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM18 3H6v4h12V3z" />
            </svg>
          </span>
          {!archived && <Link href={cardChatHref(here, searchParams.from, chatOpen)} className={`rounded-lg border px-3 py-2 text-sm hover:bg-gray-50 ${chatOpen ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white'}`} title={about?.tooltip} aria-label={about?.tooltip} aria-expanded={chatOpen}>❓</Link>}
          {!archived && (
            <EditButton href={`/admin/clients/${client.id}/edit`} />
          )}
          <ConfirmArchiveButtons id={client.id} archived={archived} />
        </div>
      </div>

      {chatOpen && about && <ChatBox about={about} title={`שאלות על ${about.label}`} source={here} />}

      <dl className="grid gap-4 sm:grid-flow-row-dense rounded-xl border border-gray-100 bg-white p-5 sm:grid-cols-2">
        <Field label="שמות נוספים" value={client.alternative_names.join(', ') || null} />
        <Field label="טלפון" value={client.phone && <PhoneValue phone={client.phone} />} />
        <Field label="טלפון נוסף" value={client.phone2 && <PhoneValue phone={client.phone2} />} className="sm:col-start-2" />
        <Field
          label="דוא״ל"
          value={
            mailHref(client.email) ? (
              <a href={mailHref(client.email) as string} target="_blank" rel="noopener noreferrer" dir="ltr" className="text-blue-600 hover:underline">{client.email}</a>
            ) : null
          }
        />
        <Field label="מגדר" value={<span className={`inline-block rounded-md px-2 py-0.5 ${genderColors[client.gender] ?? ''}`}>{genderLabels[client.gender] ?? client.gender}</span>} />
        <Field label="תאריך לידה" value={birthday} />
        <Field label="כתובת" value={client.address} />
        <Field label="מחיר אישי (₪)" value={client.special_price} />
        <Field label="דיוור שיווקי" value={consent} />
        <ExpandableField label="הערות" text={client.notes} />
        <Field label="נוצר" value={formatDate(client.created_at)} />
        <Field label="עודכן" value={client.updated_at ? formatDate(client.updated_at) : null} />
        {client.deleted_at && <Field label="הועברה לארכיון" value={formatDate(client.deleted_at)} />}
        {archived && <Field label="סיבת ההעברה" value={client.deletion_reason} />}
      </dl>

      <section className="space-y-3 rounded-xl border border-gray-100 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900">היסטוריית טיפולים</h2>
          {!blocked && (
            <Link href={`/admin/clients/${client.id}/treatments/new`} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white">
              טיפול חדש
            </Link>
          )}
          {blocked && !archived && (
            // The visible text covers phones, which have no hover
            <span title={blocked} className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{blocked}</span>
              <button type="button" disabled className="cursor-not-allowed rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-500">
                טיפול חדש
              </button>
            </span>
          )}
        </div>
        <TreatmentHistory treatments={treatments} readOnly={archived} source={here} />
      </section>

      <ClientVouchers rows={vouchers} source={here} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white px-4 py-3">
          <p className="text-xs text-gray-500">{forecast && !archived ? '💡 ' : ''}ביקור צפוי הבא (תחזית)</p>
          <p className="text-sm text-gray-900">
            {forecast && !archived ? `${formatDate(`${forecast.expected}T12:00:00Z`)}${lateDays > 0 ? ` (לפני ${lateDays} ימים)` : ''}` : 'בקרוב...'}
          </p>
        </div>
        {['מקור הפנייה', 'לקוחות מקושרות', 'שאלון רפואי', 'תורים', 'חבילות טיפולים'].map((label) => (
          <ComingSoon key={label} label={label} className="bg-white py-4" />
        ))}
      </div>
    </div>
  )
}
