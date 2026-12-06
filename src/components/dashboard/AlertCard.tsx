import Link from 'next/link'

export type AlertItem = { key: string; href: string; label: string; detail?: string }

/**
 * One reminder: a title with a count, the first few items as links, and a link to see everything.
 * Shows a calm "all clear" line when there is nothing to do.
 */
export default function AlertCard({
  title, count, items, allHref, allLabel = 'הצגת הכל', tone = 'amber', footer,
}: {
  title: string
  count: number
  items: AlertItem[]
  allHref?: string
  allLabel?: string
  tone?: 'amber' | 'red' | 'blue'
  footer?: React.ReactNode
}) {
  const badge = { amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', blue: 'bg-blue-100 text-blue-700' }[tone]
  return (
    <section className="rounded-xl border border-gray-100 bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-gray-900">{title}</h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${count === 0 ? 'bg-green-100 text-green-700' : badge}`}>{count}</span>
      </div>
      {count === 0 ? (
        <p className="text-sm text-gray-400">הכל בסדר ✓</p>
      ) : (
        <ul className="divide-y divide-gray-100 text-sm">
          {items.map((i) => (
            <li key={i.key}>
              <Link href={i.href} className="flex items-center justify-between gap-2 py-1.5 text-blue-700 hover:underline">
                <span>{i.label}</span>
                {i.detail && <span className="text-xs text-gray-500">{i.detail}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {footer}
      {allHref && count > items.length && (
        <Link href={allHref} className="mt-2 inline-block text-xs text-blue-600">{allLabel} ({count}) ←</Link>
      )}
    </section>
  )
}
