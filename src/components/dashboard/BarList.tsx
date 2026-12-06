/** Horizontal bars for a short list of labelled numbers; the biggest value fills the row. */
export default function BarList({
  rows, format = (n) => String(n), empty = 'אין נתונים עדיין',
}: {
  rows: { label: string; value: number }[]
  format?: (n: number) => string
  empty?: string
}) {
  const max = Math.max(0, ...rows.map((r) => r.value))
  if (rows.length === 0 || max === 0) return <p className="text-sm text-gray-400">{empty}</p>
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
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
}
