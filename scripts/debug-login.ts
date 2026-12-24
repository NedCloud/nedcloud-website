import { prisma } from '../src/lib/prisma'
import { compare } from 'bcryptjs'

async function debug() {
  const email = process.env.ADMIN_EMAIL
  const password = process.env.ADMIN_PASSWORD

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required')
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, password: true }
  })

  if (!user) {
    console.log('User not found')
    return
  }

  console.log('User found:', user.email)
  console.log('Password hash exists:', !!user.password)

  if (user.password) {
    const isValid = await compare(password, user.password)
    console.log('Password valid:', isValid)
  }
}

debug()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
