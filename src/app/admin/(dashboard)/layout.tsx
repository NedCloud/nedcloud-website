import { redirect } from 'next/navigation'
import { JetBrains_Mono } from 'next/font/google'
import { requireRole } from '@/lib/auth'
import { getServerSession } from '@/lib/auth-session'
import { AdminSidebar } from '@/components/admin/AdminSidebar'

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains',
  subsets: ['latin'],
  weight: ['400', '500'],
})

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()

  let checkedSession
  try {
    checkedSession = requireRole(session, ['ADMIN', 'EDITOR'])
  } catch {
    redirect('/admin/login')
  }

  return (
    <div className={`${jetbrainsMono.variable} flex min-h-screen bg-dark-950`}>
      <AdminSidebar userRole={checkedSession.user.role} />
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
