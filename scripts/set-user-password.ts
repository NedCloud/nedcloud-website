import { config } from 'dotenv'
import { hashPassword } from 'better-auth/crypto'

config({ path: ['.env.local', '.env'] })

/**
 * Provision or reset a Better Auth credential password for an existing user.
 *
 * Behavior:
 * - Always creates or updates the user's `credential` row in `accounts`.
 * - Always clears a stale `twoFactorEnabled` flag when no `two_factors` row exists.
 * - Always revokes existing sessions so the user must sign in with the new password.
 * - When `RESET_2FA=true`, also deletes `two_factors` rows (and pending 2FA
 *   verification records) and sets `twoFactorEnabled = false` so a user who lost
 *   their authenticator/backup codes can regain access and re-enroll.
 *
 * Usage:
 *   USER_EMAIL=editor@example.com USER_PASSWORD='strong-password' npx tsx scripts/set-user-password.ts
 *   USER_EMAIL=admin@example.com USER_PASSWORD='strong-password' RESET_2FA=true npx tsx scripts/set-user-password.ts
 */
async function main() {
  const { prisma } = await import('../src/lib/prisma')
  try {
    const email = process.env.USER_EMAIL?.trim()
    const password = process.env.USER_PASSWORD
    const reset2FA = process.env.RESET_2FA === 'true'

    if (!email || !password) {
      console.error('Error: USER_EMAIL and USER_PASSWORD environment variables are required')
      process.exit(1)
    }

    if (password.length < 8 || password.length > 128) {
      console.error('Error: USER_PASSWORD must be between 8 and 128 characters')
      process.exit(1)
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, twoFactorEnabled: true },
    })

    if (!user) {
      console.error(`Error: No user found with email ${email}`)
      process.exit(1)
    }

    const hashedPassword = await hashPassword(password)
    const existingCredential = await prisma.account.findFirst({
      where: { userId: user.id, providerId: 'credential' },
    })

    if (existingCredential) {
      await prisma.account.update({
        where: { id: existingCredential.id },
        data: { password: hashedPassword },
      })
    } else {
      await prisma.account.create({
        data: {
          accountId: user.id,
          providerId: 'credential',
          userId: user.id,
          password: hashedPassword,
        },
      })
    }

    if (reset2FA) {
      await prisma.twoFactor.deleteMany({ where: { userId: user.id } })
      await prisma.verification.deleteMany({
        where: {
          value: user.id,
          identifier: { startsWith: '2fa-' },
        },
      })
      if (user.twoFactorEnabled) {
        await prisma.user.update({
          where: { id: user.id },
          data: { twoFactorEnabled: false },
        })
      }
    } else {
      const twoFactorCount = await prisma.twoFactor.count({
        where: { userId: user.id },
      })
      if (user.twoFactorEnabled && twoFactorCount === 0) {
        await prisma.user.update({
          where: { id: user.id },
          data: { twoFactorEnabled: false },
        })
      }
    }

    await prisma.session.deleteMany({
      where: { userId: user.id },
    })

    console.log(
      `Updated credential password for ${user.email} (${user.role})${reset2FA ? ' and reset 2FA' : ''}`
    )
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
