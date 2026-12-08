import Link from '@/components/ui/AppLink'

export type AlertItem = { key: string; href: string; label: string; detail?: string }

function Items({ items }: { items: AlertItem[] }) {
  return (
    <ul className="divide-y divide-gray-100 text-xs sm:text-sm">
      {items.map((i) => (
        <li key={i.key}>
          {/* On narrow screens the detail goes under the name so long texts do not squeeze each other */}
          <Link href={i.href} className="flex flex-col gap-0.5 py-1.5 text-blue-700 hover:underline sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <span className="min-w-0 break-words">{i.label}</span>
            {i.detail && <span className="text-xs text-gray-500">{i.detail}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

/**
 * One reminder: a title with a count, the first few items as links, and a link to see everything.
 * With `rest`, the remaining items open in place instead of linking elsewhere.
 * Renders nothing when there is nothing to do.
 */
export default function AlertCard({
  title, count, items, rest = [], allHref, allLabel = 'הצגת הכל', tone = 'amber', footer,
}: {
  title: string
  count: number
  items: AlertItem[]
  rest?: AlertItem[]
  allHref?: string
  allLabel?: string
  tone?: 'amber' | 'red' | 'blue'
  footer?: React.ReactNode
}) {
  const badge = { amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', blue: 'bg-blue-100 text-blue-700' }[tone]
  // A reminder with nothing to do takes no space on the screen
  if (count === 0) return null
  return (
    <section className="min-w-0 rounded-xl border border-gray-100 bg-white p-3 sm:p-4">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-xs font-bold text-gray-900 sm:text-sm">{title}</h3>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>{count}</span>
      </div>
      <Items items={items} />
      {rest.length > 0 && (
        <details className="group">
          {/* The summary stays below the full list when open, so closing is where the reader ends up */}
          <summary className="mt-2 cursor-pointer list-none text-xs text-blue-600 group-open:mb-1">
            <span className="group-open:hidden">הרחב ({count})</span>
            <span className="hidden group-open:inline">צמצם</span>
          </summary>
          <Items items={rest} />
        </details>
      )}
      {footer}
      {allHref && count > items.length && (
        <Link href={allHref} className="mt-2 inline-block text-xs text-blue-600">{allLabel} ({count}) ←</Link>
      )}
    </section>
  )
}
