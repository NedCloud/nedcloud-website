import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth'
import { getServerSession } from '@/lib/auth-session'
import { AdminSidebar } from '@/components/admin/AdminSidebar'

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
    <div className="flex min-h-screen bg-dark-950">
      <AdminSidebar userRole={checkedSession.user.role} />
      <main className="flex-1 overflow-auto">
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
