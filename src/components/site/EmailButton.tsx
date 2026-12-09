'use client'

import { useState } from 'react'
import { emailAddress } from '@/lib/site/contact'

/** Shows a button first; the address appears, and the mail app opens, only after a tap. */
export default function EmailButton({ className }: { className: string }) {
  const [address, setAddress] = useState<string | null>(null)

  if (address) {
    return <a href={`mailto:${address}`} dir="ltr" className={className}>{address}</a>
  }
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const found = emailAddress()
        setAddress(found)
        window.location.href = `mailto:${found}`
      }}
    >
      ✉️ שלחי מייל
    </button>
  )
}
