import { prisma } from '../src/lib/prisma'
import { hash } from 'bcryptjs'

async function fixPassword() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required')
  }

  const passwordHash = await hash(password, 12)

  const updated = await prisma.user.update({
    where: { email },
    data: { password: passwordHash }
  })

  console.log('User updated:', updated.email)
}

fixPassword()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
