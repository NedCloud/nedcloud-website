import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, testimonialSchema } from '@/lib/validations'
import { getClientIp, getUserAgent } from '@/lib/request'

const apiRateLimit = rateLimit('api')

export async function GET(request: NextRequest) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)

  try {
    const { searchParams } = new URL(request.url)
    const all = searchParams.get('all') === 'true'

    if (all) {
      try {
        requireRole(session, ['ADMIN', 'EDITOR'])
      } catch (error) {
        const status = error instanceof Error && error.message === 'Forbidden: insufficient role' ? 403 : 401
        return NextResponse.json({ error: error instanceof Error ? error.message : 'Unauthorized' }, { status })
      }
    }

    const testimonials = await prisma.testimonial.findMany({
      where: all ? {} : { approved: true, featured: true },
      orderBy: { createdAt: 'desc' },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/testimonials',
      session?.user?.id,
      200
    )

    const response = NextResponse.json(testimonials)
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    response.headers.set('Pragma', 'no-cache')
    response.headers.set('Expires', '0')
    return response
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch testimonials' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)

  let checkedSession
  try {
    checkedSession = requireRole(session, ['ADMIN', 'EDITOR'])
  } catch (error) {
    const status = error instanceof Error && error.message === 'Forbidden: insufficient role' ? 403 : 401
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/testimonials',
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
    const validation = validate(testimonialSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const testimonial = await prisma.testimonial.create({
      data: {
        name: d.name,
        role: d.role || null,
        company: d.company || null,
        content: d.content,
        avatar: d.avatar || null,
        rating: d.rating ?? 5,
        featured: d.featured || false,
        approved: d.approved || false,
      },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/testimonials',
      checkedSession.user.id,
      201
    )

    return NextResponse.json(testimonial, { status: 201 })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/testimonials',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to create testimonial' },
      { status: 500 }
    )
  }
}