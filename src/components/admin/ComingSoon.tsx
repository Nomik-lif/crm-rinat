/** Greyed-out placeholder for a later-phase feature. The visible label covers phones, which have no hover. */
export default function ComingSoon({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div
      title="בקרוב..."
      aria-disabled="true"
      className={`flex cursor-not-allowed select-none items-center justify-between gap-2 rounded-lg border border-dashed border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-400 ${className}`}
    >
      <span>{label}</span>
      <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-500">בקרוב</span>
    </div>
  )
}
