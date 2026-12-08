import Link from '@/components/ui/AppLink'
import Logo from '@/components/brand/Logo'

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center p-8">
      {/* Top-left on screen (physical left, not the RTL start). /admin sends signed-out visitors to the login page. */}
      <Link
        href="/admin"
        className="absolute left-4 top-4 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        כניסה למערכת ניהול
      </Link>
      <Logo className="mb-4 h-24 w-24 text-[#1c2340]" />
      <h1 className="text-3xl font-bold" style={{ color: '#1c2340' }}>
        רינת — ניהול קליניקה
      </h1>
      <p className="mt-4 text-gray-500">מערכת בפיתוח</p>
    </main>
  )
}
