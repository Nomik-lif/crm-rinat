'use client'

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
      <p className="mb-3">משהו השתבש בטעינת הנתונים. אפשר לנסות שוב.</p>
      <button onClick={reset} className="rounded-lg bg-red-600 px-4 py-2 text-sm text-white">נסי שוב</button>
    </div>
  )
}
