/**
 * Horizontal bars for a short list of labelled numbers; the biggest value fills the row.
 * With `shown`, rows past that number are folded away and open in place.
 */
export default function BarList({
  rows, format = (n) => String(n), empty = 'אין נתונים עדיין', shown = rows.length,
}: {
  rows: { label: string; value: number }[]
  format?: (n: number) => string
  empty?: string
  shown?: number
}) {
  const max = Math.max(0, ...rows.map((r) => r.value))
  if (rows.length === 0 || max === 0) return <p className="text-sm text-gray-400">{empty}</p>
  // One scale for the visible and the folded rows, so their bars stay comparable
  const list = (part: typeof rows) => (
    <ul className="space-y-2">
      {part.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="mb-0.5 flex justify-between gap-2 text-gray-700">
            <span>{r.label}</span>
            <span dir="ltr" className="text-gray-500">{format(r.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-gray-100">
            <div className="h-2 rounded-full bg-blue-500" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
  return (
    <>
      {list(rows.slice(0, shown))}
      {rows.length > shown && (
        <details className="group">
          <summary className="mt-2 cursor-pointer list-none text-xs text-blue-600 group-open:mb-2">
            <span className="group-open:hidden">הרחב ({rows.length})</span>
            <span className="hidden group-open:inline">צמצם</span>
          </summary>
          {list(rows.slice(shown))}
        </details>
      )}
    </>
  )
}
