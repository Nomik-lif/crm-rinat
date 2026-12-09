import Link from '@/components/ui/AppLink'

/** One key number; links to the matching list when `href` is given. */
export default function Kpi({ label, value, href, note }: { label: string; value: string; href?: string; note?: string }) {
  const body = (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
      {note && <p className="mt-0.5 text-xs text-gray-400">{note}</p>}
    </div>
  )
  return href ? <Link href={href} className="block hover:opacity-80">{body}</Link> : body
}
