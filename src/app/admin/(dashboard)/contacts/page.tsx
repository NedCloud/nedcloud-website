import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth'
import { getServerSession } from '@/lib/auth-session'
import { prisma } from '@/lib/prisma'
import { ContactsManager, type ContactStatus } from '@/components/admin/ContactsManager'

const VALID_STATUSES = new Set<ContactStatus>(['new', 'read', 'replied', 'archived'])

function normalizeStatus(status: string): ContactStatus {
  return VALID_STATUSES.has(status as ContactStatus) ? (status as ContactStatus) : 'new'
}

export default async function AdminContactsPage() {
  const session = await getServerSession()

  if (!session?.user) {
    redirect('/admin/login')
  }

  try {
    requireRole(session, ['ADMIN'])
  } catch {
    redirect('/admin')
  }

  const contacts = await prisma.contactSubmission.findMany({
    orderBy: { createdAt: 'desc' },
  })

  const typedContacts = contacts.map((c) => ({
    ...c,
    status: normalizeStatus(c.status),
  }))

  return <ContactsManager initialContacts={typedContacts} />
}