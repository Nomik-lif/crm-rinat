/** One greyed-out sharing option; the tooltip says it is coming. */
function Soon({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span
      title={`${label} — בקרוב`}
      aria-label={`${label} (בקרוב)`}
      aria-disabled="true"
      className="flex h-10 w-10 cursor-not-allowed select-none items-center justify-center rounded-lg border border-dashed border-gray-300 text-gray-300"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">{children}</svg>
    </span>
  )
}

/** Sharing a voucher by Gmail or WhatsApp is a later-version feature. */
export default function ShareIcons() {
  return (
    <div className="flex gap-2">
      <Soon label="שיתוף בדוא״ל">
        {/* Gmail: the envelope with its M */}
        <path d="M3 19V6.5l9 7 9-7V19" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
      </Soon>
      <Soon label="שיתוף בוואטסאפ">
        {/* WhatsApp: speech bubble with a handset */}
        <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 7.8c.3 0 .6 0 .8.5l.8 1.9-.7.9c.7 1.4 1.8 2.5 3.2 3.2l.9-.9 1.9.9c-.1 1.3-1.1 2-2.2 2-3.2-.2-6.8-3.8-6.9-6.9 0-1 .8-1.6 2.2-1.6z" fill="currentColor" />
      </Soon>
    </div>
  )
}
