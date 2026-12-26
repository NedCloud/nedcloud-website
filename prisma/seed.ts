import { config } from 'dotenv'
import { hashPassword } from 'better-auth/crypto'
import {
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS_CONTENT,
  OWNER_TEAM_MEMBER,
} from './content'

config({ path: ['.env.local', '.env'] })

async function main() {
  const { prisma } = await import('../src/lib/prisma')
  try {
    const adminEmail = process.env.ADMIN_EMAIL
    const adminPassword = process.env.ADMIN_PASSWORD

    if (!adminEmail || !adminPassword) {
      console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables must be set')
      console.error('Example: ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=securepassword npx prisma db seed')
      process.exit(1)
    }

    if (adminPassword.length < 8 || adminPassword.length > 128) {
      console.error('Error: ADMIN_PASSWORD must be between 8 and 128 characters')
      process.exit(1)
    }

    const resetContent = process.env.SEED_RESET_CONTENT === 'true'
    const rotatePassword = process.env.SEED_ROTATE_PASSWORD === 'true'

    const adminUser = await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        email: adminEmail,
        name: 'Admin User',
        emailVerified: true,
        role: 'ADMIN',
      },
    })

    // Prevent lockout if twoFactorEnabled is stale with no Better Auth two_factors row
    const twoFactorCount = await prisma.twoFactor.count({
      where: { userId: adminUser.id },
    })
    if (adminUser.twoFactorEnabled && twoFactorCount === 0) {
      await prisma.user.update({
        where: { id: adminUser.id },
        data: { twoFactorEnabled: false },
      })
    }

    const existingCredential = await prisma.account.findFirst({
      where: {
        userId: adminUser.id,
        providerId: 'credential',
      },
    })

    if (existingCredential) {
      if (rotatePassword) {
        const hashedPassword = await hashPassword(adminPassword)
        await prisma.account.update({
          where: { id: existingCredential.id },
          data: { password: hashedPassword },
        })
      }
    } else {
      const hashedPassword = await hashPassword(adminPassword)
      await prisma.account.create({
        data: {
          accountId: adminUser.id,
          providerId: 'credential',
          userId: adminUser.id,
          password: hashedPassword,
        },
      })
    }

    await prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: {},
      create: {
        id: 'default',
        ...DEFAULT_SITE_SETTINGS_CONTENT,
      },
    })

    for (const service of DEFAULT_SERVICES) {
      const { legacySlug, ...data } = service
      const existing =
        (await prisma.service.findUnique({ where: { slug: data.slug } })) ??
        (legacySlug && legacySlug !== data.slug
          ? await prisma.service.findUnique({ where: { slug: legacySlug } })
          : null)

      if (!existing) {
        await prisma.service.create({ data })
      }
    }

    const testimonials = [
      {
        name: 'Dennis Wals',
        role: 'IT Infrastructure Lead',
        company: 'Enterprise Client',
        content:
          'Michel van Kessel is one of the best, if not the best Cisco ACI designer and troubleshooter in the Netherlands and played an integral part in successfully migrating our datacenters.',
        rating: 5,
        featured: true,
        approved: true,
      },
    ]

    await prisma.$transaction(async (tx) => {
      if (resetContent) {
        await tx.testimonial.deleteMany({})
      }

      const existingTestimonials = await tx.testimonial.count()
      if (existingTestimonials === 0) {
        for (const testimonial of testimonials) {
          await tx.testimonial.create({
            data: testimonial,
          })
        }
      }
    })

    await prisma.teamMember.upsert({
      where: { id: OWNER_TEAM_MEMBER.id },
      update: {},
      create: OWNER_TEAM_MEMBER,
    })

    console.log('Seed data created successfully!')
    console.log(`Admin user: ${adminUser.email}`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
