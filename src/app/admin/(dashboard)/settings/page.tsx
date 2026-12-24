import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth-session'
import { prisma } from '@/lib/prisma'
import { SettingsManager } from '@/components/admin/SettingsManager'

export default async function AdminSettingsPage() {
  const session = await getServerSession()

  if (!session?.user?.id) {
    redirect('/admin/login')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      twoFactorEnabled: true,
    },
  })

  if (!user) {
    redirect('/admin/login')
  }

  return (
    <SettingsManager
      initialUser={{ name: user.name, email: user.email }}
      initialTwoFactorEnabled={user.twoFactorEnabled}
    />
  )
}
