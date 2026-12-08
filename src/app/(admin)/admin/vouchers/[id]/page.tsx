import ClientPhoto from '@/components/clients/photo/ClientPhoto'
import Link from '@/components/ui/AppLink'
import { notFound } from 'next/navigation'
import EditButton from '@/components/ui/EditButton'
import ShareIcons from '@/components/vouchers/ShareIcons'
import VoucherStatusButtons from '@/components/vouchers/VoucherStatusButtons'
import OtherVouchers from '@/components/vouchers/OtherVouchers'
import VoucherVersions from '@/components/vouchers/VoucherVersions'
import { getClient, listClients } from '@/lib/clients/queries'
import ChatBox from '@/components/chat/ChatBox'
import BackToSource from '@/components/nav/BackToSource'
import { aboutItem } from '@/lib/chat/about'
import { cardChatHref, withFrom } from '@/lib/nav/from'
import { getTreatment } from '@/lib/treatments/queries'
import { partyClientId } from '@/lib/vouchers/party'
import { getVoucher, listLinkedVouchers } from '@/lib/vouchers/queries'
import { treatmentLinkText } from '@/lib/vouchers/redemption'
import { otherVouchers } from '@/lib/vouchers/related'
import { effectiveStatus, statusColors, statusLabels, type VoucherStatus } from '@/lib/vouchers/status'
import { isHttpUrl } from '@/lib/vouchers/warnings'
import { dateFormatter } from '@/lib/dates/formatter'

const when = (iso: string) =>
  dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))
const day = (iso: string | null) =>
  iso ? dateFormatter('he-IL', { timeZone: 'Asia/Jerusalem', dateStyle: 'short' }).format(new Date(`${iso}T12:00:00Z`)) : '—'

const sourceLabels: Record<string, string> = { crm: 'נוצר במערכת', legacy_import: 'יובא מהגיליון הישן', legacy_sync: 'סונכרן מהגיליון' }

function Link2({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="text-blue-600 underline">{children}</Link>
}

/** A stored link is shown as a link only when it is a valid web address; anything else is shown as plain text. */
function Linked({ url }: { url: string | null }) {
  if (!url) return <>—</>
  return isHttpUrl(url) ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline" dir="ltr">פתיחה</a> : <span dir="ltr">{url}</span>
}

export default async function VoucherCardPage({ params, searchParams }: { params: { id: string }; searchParams: { v?: string; from?: string; chat?: string } }) {
  const found = await getVoucher(params.id)
  if (!found) notFound()
  const { voucher, versions } = found
  const latest = versions[0]
  const shown = versions.find((v) => String(v.version) === searchParams.v) ?? latest
  if (!shown) notFound()

  const archived = voucher.deleted_at !== null
  const here = `/admin/vouchers/${voucher.id}`
  const chatOpen = !archived && searchParams.chat === '1'
  const about = aboutItem(`voucher:${voucher.id}`, { clients: [], treatments: [], vouchers: [voucher] })
  const status = effectiveStatus(voucher.status as VoucherStatus, latest.expiry_date, new Date())
  const [redeemedClient, kept, clients, allVouchers] = await Promise.all([
    voucher.redeemed_client_id ? getClient(voucher.redeemed_client_id) : null,
    voucher.duplicate_of ? getVoucher(voucher.duplicate_of) : null,
    listClients(),
    listLinkedVouchers(),
  ])
  const redeemedIn = voucher.redeemed_client_id && voucher.treatment_id
    ? await getTreatment(voucher.redeemed_client_id, voucher.treatment_id)
    : null
  const sameParty = (role: 'payer' | 'receiver') => otherVouchers(allVouchers, voucher.id, {
    name: role === 'payer' ? shown.payer_name : shown.receiver_name,
    clientId: role === 'payer' ? shown.payer_client_id : shown.receiver_client_id,
  }, clients)

  const party = (name: string | null, clientId: string | null) => {
    const id = partyClientId(name, clientId, clients)
    if (!name) return '—'
    if (!id) return name
    return (
      <span className="flex items-center gap-2">
        <Link2 href={withFrom(`/admin/clients/${id}`, here)}>{name}</Link2>
        <ClientPhoto clientId={id} token={clients.find((c) => c.id === id)?.photo_token} name={name} />
      </span>
    )
  }

  const details: [string, React.ReactNode, boolean?][] = [
    ['למי (מקבל/ת)', party(shown.receiver_name, shown.receiver_client_id)],
    ['ממי (משלם/ת)', party(shown.payer_name, shown.payer_client_id)],
    ['סוג שובר', shown.voucher_type ?? '—'],
    ['סכום (₪)', shown.amount?.toString() ?? '—'],
    ['תאריך הזמנה', day(voucher.date_ordered)],
    ['תוקף עד', day(shown.expiry_date)],
    ['סטטוס', <span key="status" className={`inline-block rounded-full px-2 py-0.5 text-xs ${statusColors[status]}`}>{statusLabels[status]}</span>],
    ['תאריך מימוש', voucher.used_at ? when(voucher.used_at).split(',')[0] : '—'],
    ['תוכן השובר (הקדשה וברכה)', shown.content ?? '—', true],
    ['הערות', shown.notes ?? '—', true],
    ['PDF', <Linked key="pdf" url={shown.pdf_url} />],
    ['תמונה (JPG)', <Linked key="jpg" url={shown.jpg_url} />],
    ['מקור', sourceLabels[voucher.source] ?? voucher.source],
    ['נוצר', when(voucher.created_at)],
    ...(archived
      ? ([['הועבר לארכיון', when(voucher.deleted_at as string)], ['סיבת ההעברה', voucher.deletion_reason ?? '—']] as [string, React.ReactNode][])
      : []),
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap gap-4">
        <Link href="/admin/vouchers" className="text-sm text-blue-600">→ חזרה לרשימת השוברים</Link>
        <BackToSource from={searchParams.from} skip={[here]} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">
          🎟️ שובר <span dir="ltr">{voucher.voucher_number}</span>
          <span className={`ms-2 rounded-full px-2 py-0.5 text-xs font-normal ${statusColors[status]}`}>{statusLabels[status]}</span>
          {archived && <span className="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-normal text-red-700">בארכיון</span>}
        </h1>
        <div className="flex flex-wrap gap-2">
          {/* Sharing is a later-version feature; the greyed icons show where it will live */}
          <ShareIcons />
          {!archived && <Link href={cardChatHref(here, searchParams.from, chatOpen)} className={`rounded-lg border px-3 py-2 text-sm hover:bg-gray-50 ${chatOpen ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white'}`} title={about?.tooltip} aria-label={about?.tooltip} aria-expanded={chatOpen}>❓</Link>}
          {!archived && (
            <EditButton href={`/admin/vouchers/${voucher.id}/new-version`} label="עדכון השובר" />
          )}
          <VoucherStatusButtons id={voucher.id} status={voucher.status as VoucherStatus} archived={archived} />
        </div>
      </div>

      {chatOpen && about && <ChatBox about={about} title={`שאלות על ${about.label}`} source={here} />}

      <VoucherVersions voucherId={voucher.id} versions={versions} selected={shown.version} />
      {shown.version !== latest.version && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          זו גרסה קודמת (לקריאה בלבד). <Link2 href={`/admin/vouchers/${voucher.id}`}>לגרסה האחרונה</Link2>
        </p>
      )}

      <dl className="grid gap-4 rounded-xl border border-gray-100 bg-white p-5 sm:grid-cols-2">
        {details.map(([label, value, wide]) => (
          <div key={label} className={wide ? 'sm:col-span-2' : undefined}>
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="whitespace-pre-wrap text-sm text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>

      {voucher.status === 'used' && redeemedClient && voucher.treatment_id && (
        <section className="rounded-xl border border-gray-100 bg-white p-5 text-sm text-gray-900">
          <h2 className="mb-2 font-medium">מימוש</h2>
          <p>
            <Link2 href={withFrom(`/admin/clients/${redeemedClient.id}/treatments/${voucher.treatment_id}`, here)}>{treatmentLinkText(redeemedIn?.treatment_date ?? null)}</Link2>
            {' · '}
            <Link2 href={withFrom(`/admin/clients/${redeemedClient.id}`, here)}>{redeemedClient.first_name} {redeemedClient.last_name}</Link2>
          </p>
        </section>
      )}
      {voucher.status === 'duplicate' && kept && (
        <p className="rounded-xl border border-gray-100 bg-white p-5 text-sm text-gray-900">
          כפול של <Link2 href={withFrom(`/admin/vouchers/${kept.voucher.id}`, here)}>{kept.voucher.voucher_number}</Link2>
        </p>
      )}

      <OtherVouchers title="שוברים נוספים של המזמינה" rows={sameParty('payer')} source={here} />
      <OtherVouchers title="שוברים נוספים של המקבלת" rows={sameParty('receiver')} source={here} />
    </div>
  )
}
