import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { DEFAULT_THEME, resolveTheme, type Theme } from '@/lib/themes'
import { DEFAULT_SITE_SETTINGS_CONTENT } from '../../prisma/content'

export interface PublicSiteSettings {
  id: string
  siteName: string
  siteTagline: string | null
  siteDescription: string | null
  logo: string | null
  favicon: string | null
  email: string | null
  phone: string | null
  address: string | null
  socialLinks: {
    linkedin?: string
    github?: string
    twitter?: string
  } | null
  theme: Theme
}

const DEFAULT_SETTINGS: PublicSiteSettings = {
  id: 'default',
  siteName: DEFAULT_SITE_SETTINGS_CONTENT.siteName,
  siteTagline: DEFAULT_SITE_SETTINGS_CONTENT.siteTagline,
  siteDescription: DEFAULT_SITE_SETTINGS_CONTENT.siteDescription,
  logo: null,
  favicon: null,
  email: DEFAULT_SITE_SETTINGS_CONTENT.email,
  phone: null,
  address: DEFAULT_SITE_SETTINGS_CONTENT.address,
  socialLinks: DEFAULT_SITE_SETTINGS_CONTENT.socialLinks,
  theme: DEFAULT_THEME,
}

function parseSocialLinks(
  value: unknown
): PublicSiteSettings['socialLinks'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  const obj = value as Record<string, unknown>
  return {
    linkedin: typeof obj.linkedin === 'string' && obj.linkedin ? obj.linkedin : undefined,
    github: typeof obj.github === 'string' && obj.github ? obj.github : undefined,
    twitter: typeof obj.twitter === 'string' && obj.twitter ? obj.twitter : undefined,
  }
}

export const getSiteSettings = cache(async (): Promise<PublicSiteSettings> => {
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: 'default' },
    })

    if (!row) {
      return DEFAULT_SETTINGS
    }

    return {
      id: row.id,
      siteName: row.siteName,
      siteTagline: row.siteTagline,
      siteDescription: row.siteDescription,
      logo: row.logo,
      favicon: row.favicon,
      email: row.email,
      phone: row.phone,
      address: row.address,
      socialLinks: parseSocialLinks(row.socialLinks),
      theme: resolveTheme(row.theme),
    }
  } catch {
    return DEFAULT_SETTINGS
  }
})
