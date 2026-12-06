/**
 * The clinic mark: a diamond holding a stylized sedge (a tall seed head and curving blades) over a small chevron.
 * Drawn in one colour (currentColor) so it follows the text colour around it.
 */
export default function Logo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="לוגו קליניקת רינת" xmlns="http://www.w3.org/2000/svg">
      {/* Diamond frame */}
      <polygon points="50,3 97,50 50,97 3,50" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      {/* Seed head and stalk */}
      <ellipse cx="50" cy="24" rx="3.5" ry="9" fill="currentColor" />
      <path d="M49 33 L51 33 L51.6 70 L48.4 70 Z" fill="currentColor" />
      {/* Blades curving left and right */}
      <path d="M46 72 C44 56 36 46 27 38 C38 47 47 58 50 72 Z" fill="currentColor" opacity="0.75" />
      <path d="M54 72 C56 56 64 46 73 38 C62 47 53 58 50 72 Z" fill="currentColor" opacity="0.75" />
      <path d="M44 72 C44 62 40 54 34 50 C42 56 48 64 49 72 Z" fill="currentColor" opacity="0.5" />
      <path d="M56 72 C56 62 60 54 66 50 C58 56 52 64 51 72 Z" fill="currentColor" opacity="0.5" />
      {/* Chevron at the base */}
      <path d="M38 74 L50 84 L62 74 L62 79 L50 89 L38 79 Z" fill="currentColor" />
    </svg>
  )
}
