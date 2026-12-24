import { prisma } from '../src/lib/prisma'

async function main() {
  const email = process.env.ADMIN_EMAIL
  if (!email) {
    throw new Error('ADMIN_EMAIL environment variable is required')
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
      twoFactorSecret: true,
      password: true,
    },
  })

  if (!user) {
    console.log('User not found')
    return
  }

  console.log(
    JSON.stringify(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        twoFactorEnabled: user.twoFactorEnabled,
        hasTwoFactorSecret: user.twoFactorSecret !== null,
        hasPassword: user.password !== null,
      },
      null,
      2
    )
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
