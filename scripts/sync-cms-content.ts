import { config } from 'dotenv'
import {
  DEFAULT_SERVICES,
  DEFAULT_SITE_SETTINGS_CONTENT,
  OWNER_TEAM_MEMBER,
} from '../prisma/content'

config({ path: ['.env.local', '.env'] })

async function main() {
  const { prisma } = await import('../src/lib/prisma')
  try {
    await prisma.$transaction(async (tx) => {
      await tx.siteSettings.upsert({
        where: { id: 'default' },
        update: {
          siteTagline: DEFAULT_SITE_SETTINGS_CONTENT.siteTagline,
          siteDescription: DEFAULT_SITE_SETTINGS_CONTENT.siteDescription,
          address: DEFAULT_SITE_SETTINGS_CONTENT.address,
        },
        create: {
          id: 'default',
          ...DEFAULT_SITE_SETTINGS_CONTENT,
        },
      })

      await tx.teamMember.upsert({
        where: { id: OWNER_TEAM_MEMBER.id },
        update: {
          name: OWNER_TEAM_MEMBER.name,
          role: OWNER_TEAM_MEMBER.role,
          bio: OWNER_TEAM_MEMBER.bio,
          order: OWNER_TEAM_MEMBER.order,
          published: OWNER_TEAM_MEMBER.published,
        },
        create: OWNER_TEAM_MEMBER,
      })

      for (const service of DEFAULT_SERVICES) {
        const { legacySlug, ...data } = service
        const existingNew = await tx.service.findUnique({ where: { slug: data.slug } })
        const existingLegacy =
          legacySlug && legacySlug !== data.slug
            ? await tx.service.findUnique({ where: { slug: legacySlug } })
            : null

        if (existingNew) {
          await tx.service.update({
            where: { id: existingNew.id },
            data,
          })
          if (existingLegacy && existingLegacy.published) {
            await tx.service.update({
              where: { id: existingLegacy.id },
              data: { published: false },
            })
          }
        } else if (existingLegacy) {
          await tx.service.update({
            where: { id: existingLegacy.id },
            data,
          })
        } else {
          await tx.service.create({ data })
        }
      }
    })

    console.log('CMS content synced successfully (SiteSettings, TeamMember, and 4 Services).')
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error('Failed to sync CMS content:', error)
  process.exit(1)
})
