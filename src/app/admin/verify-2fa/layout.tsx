import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth-session'

export default async function AdminVerify2FALayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getServerSession()

  if (session?.user) {
    redirect('/admin')
  }

  return children
}
