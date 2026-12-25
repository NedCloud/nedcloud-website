import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { getSiteSettings } from '@/lib/site-settings'
import { DEFAULT_THEME } from '@/lib/themes'
import { rateLimit } from '@/lib/rateLimit'
import { validate, siteSettingsSchema } from '@/lib/validations'
import { logAPIRequest } from '@/lib/security-logger'
import { getClientIp, getUserAgent } from '@/lib/request'

const apiRateLimit = rateLimit('api')

export async function GET(request: NextRequest) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  try {
    const settings = await getSiteSettings()
    return NextResponse.json(settings)
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch site settings' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)

  let checkedSession
  try {
    checkedSession = requireRole(session, ['ADMIN'])
  } catch (error) {
    const status =
      error instanceof Error && error.message === 'Forbidden: insufficient role'
        ? 403
        : 401
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/settings',
      session?.user?.id,
      status
    )
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unauthorized' },
      { status }
    )
  }

  try {
    const body = await request.json()
    const validation = validate(siteSettingsSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const socialLinks = d.socialLinks
      ? {
          linkedin: d.socialLinks.linkedin || undefined,
          github: d.socialLinks.github || undefined,
          twitter: d.socialLinks.twitter || undefined,
        }
      : undefined

    const settings = await prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: {
        siteName: d.siteName,
        siteTagline: d.siteTagline || null,
        siteDescription: d.siteDescription || null,
        email: d.email || null,
        phone: d.phone || null,
        address: d.address || null,
        ...(socialLinks !== undefined ? { socialLinks } : {}),
        ...(d.theme !== undefined ? { theme: d.theme } : {}),
      },
      create: {
        id: 'default',
        siteName: d.siteName,
        siteTagline: d.siteTagline || null,
        siteDescription: d.siteDescription || null,
        email: d.email || null,
        phone: d.phone || null,
        address: d.address || null,
        socialLinks: socialLinks ?? {},
        theme: d.theme ?? DEFAULT_THEME,
      },
    })

    revalidatePath('/', 'layout')

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/settings',
      checkedSession.user.id,
      200
    )

    return NextResponse.json(settings)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/settings',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to update site settings' },
      { status: 500 }
    )
  }
}
