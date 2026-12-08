import Link from '@/components/ui/AppLink'

/** The pencil on a card that opens its edit form. */
export default function EditButton({ href, label = 'עריכה' }: { href: string; label?: string }) {
  return (
    <Link href={href} title={label} aria-label={label} className="rounded-lg bg-blue-600 px-3.5 py-2 text-base leading-5 text-white hover:bg-blue-700">
      {/* A text pencil, so it takes the white colour (the emoji would not) */}
      ✎
    </Link>
  )
}
