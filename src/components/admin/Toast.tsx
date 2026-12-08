'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

const messages: Record<string, string> = {
  created: 'הלקוחה נוספה',
  updated: 'השינויים נשמרו',
  archived: 'הלקוחה הועברה לארכיון',
  restored: 'הלקוחה שוחזרה',
  photo_saved: 'התמונה נשמרה',
  photo_removed: 'התמונה הוסרה',
  treatment_created: 'הטיפול נשמר',
  treatment_updated: 'השינויים נשמרו',
  treatment_archived: 'הטיפול הועבר לארכיון',
  treatment_restored: 'הטיפול שוחזר',
  treatment_voucher_not_claimed: 'הטיפול נשמר, אבל השובר לא סומן כמנוצל כי הוא כבר לא זמין. בדקי את השובר.',
  voucher_created: 'השובר נשמר',
  voucher_version_created: 'הגרסה החדשה נשמרה',
  voucher_updated: 'השובר עודכן',
  voucher_archived: 'השובר הועבר לארכיון',
  voucher_restored: 'השובר שוחזר',
}

/** Shows the confirmation named in ?toast=, then removes it from the address. */
export default function Toast() {
  const params = useSearchParams()
  const pathname = usePathname()
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const next = messages[params.get('toast') ?? '']
    if (!next) return
    setMessage(next)
    // Only the address changes. A router navigation here would load the whole page again.
    window.history.replaceState(null, '', pathname)
  }, [params, pathname])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 3500)
    return () => clearTimeout(timer)
  }, [message])

  if (!message) return null
  return (
    <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-green-700 px-5 py-3 text-sm text-white shadow-lg">
      {message}
    </div>
  )
}
