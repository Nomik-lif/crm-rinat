'use client'

import Link from '@/components/ui/AppLink'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import Logo from '@/components/brand/Logo'
import ComingSoon from '@/components/admin/ComingSoon'
import { signOut } from '@/lib/actions/auth'

const navItems = [
  { href: '/admin', label: 'לוח בקרה', icon: '📊' },
  { href: '/admin/clients', label: 'לקוחות', icon: '👥' },
  { href: '/admin/treatments', label: 'היסטוריית טיפולים', icon: '💆' },
  { href: '/admin/vouchers', label: 'שוברים', icon: '🎟️' },
  { href: '/admin/treatment-types', label: 'סוגי טיפולים', icon: '🌿' },
  { href: '/admin/reports', label: 'דוחות', icon: '📈' },
]

const comingSoon = ['📦 חבילות', '📅 יומן']

export default function AdminSidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  // Close the phone menu after navigating
  useEffect(() => setOpen(false), [pathname])

  return (
    <aside className="flex shrink-0 flex-col border-b border-gray-200 bg-white md:min-h-screen md:w-56 md:border-b-0 md:border-l">
      <div className="flex items-center justify-between border-gray-100 px-5 py-4 md:border-b">
        {/* The banner leads back to the control panel (home) from every admin page */}
        <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2.5 hover:opacity-80">
          <Logo className="h-9 w-9 shrink-0 text-gray-800" />
          <span>
            <span className="block text-base font-bold text-gray-900">קליניקת רינת</span>
            <span className="mt-0.5 block text-xs text-gray-400">מערכת ניהול</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 md:hidden"
        >
          ☰ תפריט
        </button>
      </div>

      <div className={`${open ? 'flex' : 'hidden'} flex-1 flex-col md:flex`}>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            )
          })}
          {comingSoon.map((label) => (
            <ComingSoon key={label} label={label} className="border-transparent" />
          ))}
        </nav>

        <div className="border-t border-gray-100 px-3 pb-5 pt-3">
          <form action={signOut}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700"
            >
              <span>🚪</span>
              <span>יציאה</span>
            </button>
          </form>
        </div>
      </div>
    </aside>
  )
}
