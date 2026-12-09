import type { Metadata } from 'next'
import './fonts.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'רינת — ניהול קליניקה',
  description: 'מערכת ניהול קליניקה לשיאצו ועיסוי',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="he" dir="rtl">
      <body className="font-heebo">
        {children}
      </body>
    </html>
  )
}
