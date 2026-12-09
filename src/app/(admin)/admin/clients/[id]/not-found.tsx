import Link from '@/components/ui/AppLink'

export default function ClientNotFound() {
  return (
    <div className="text-gray-600">
      <p className="mb-3">הלקוחה לא נמצאה.</p>
      <Link href="/admin/clients" className="text-blue-600 underline">חזרה לרשימה</Link>
    </div>
  )
}
