'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/lib/actions/auth'

const navItems = [
  { href: '/admin', label: 'לוח בקרה', icon: '📊' },
  { href: '/admin/clients', label: 'לקוחות', icon: '👥' },
  { href: '/admin/treatments', label: 'טיפולים', icon: '🌿' },
  { href: '/admin/vouchers', label: 'שוברים', icon: '🎟️' },
  { href: '/admin/reports', label: 'דוחות', icon: '📈' },
]

export default function AdminSidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-56 bg-white border-l border-gray-200 flex flex-col min-h-screen shrink-0">
      {/* Header */}
      <div className="px-5 py-5 border-b border-gray-100">
        <p className="font-bold text-gray-900 text-base">קליניקת רינת</p>
        <p className="text-xs text-gray-400 mt-0.5">מערכת ניהול</p>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href ||
            (item.href !== '/admin' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Sign out */}
      <div className="px-3 pb-5 border-t border-gray-100 pt-3">
        <form action={signOut}>
          <button
            type="submit"
            className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
          >
            <span>🚪</span>
            <span>יציאה</span>
          </button>
        </form>
      </div>
    </aside>
  )
}
