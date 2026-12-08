import Link from '@/components/ui/AppLink'

/** The pencil on a card that opens its edit form. */
export default function EditButton({ href, label = 'עריכה' }: { href: string; label?: string }) {
  return (
    <Link href={href} title={label} aria-label={label} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm hover:bg-gray-50">
      ✏️
    </Link>
  )
}
