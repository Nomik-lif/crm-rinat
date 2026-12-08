import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'
import Toast from '@/components/admin/Toast'
import { createClient } from '@/lib/supabase/server'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <div className="flex min-h-screen flex-col bg-gray-200 md:flex-row" dir="rtl">
      <AdminSidebar />
      <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      <Suspense>
        <Toast />
      </Suspense>
    </div>
  )
}
