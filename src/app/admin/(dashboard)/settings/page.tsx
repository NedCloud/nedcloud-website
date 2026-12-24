import { redirect } from 'next/navigation'
import { getServerSession } from '@/lib/auth-session'
import { getSiteSettings } from '@/lib/site-settings'
import { prisma } from '@/lib/prisma'
import { SettingsManager } from '@/components/admin/SettingsManager'

export default async function AdminSettingsPage() {
  const session = await getServerSession()

  if (!session?.user?.id) {
    redirect('/admin/login')
  }

  const [user, siteSettings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        role: true,
        twoFactorEnabled: true,
      },
    }),
    getSiteSettings(),
  ])

  if (!user) {
    redirect('/admin/login')
  }

  return (
    <SettingsManager
      initialUser={{ name: user.name, email: user.email }}
      initialTwoFactorEnabled={user.twoFactorEnabled}
      initialSiteSettings={user.role === 'ADMIN' ? siteSettings : null}
    />
  )
}
