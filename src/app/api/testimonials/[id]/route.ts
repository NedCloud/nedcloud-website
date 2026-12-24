import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, testimonialUpdateSchema } from '@/lib/validations'
import { getClientIp, getUserAgent } from '@/lib/request'

const apiRateLimit = rateLimit('api')

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)
  const isPrivileged = session?.user?.role === 'ADMIN' || session?.user?.role === 'EDITOR'

  try {
    const { id } = await params
    const testimonial = await prisma.testimonial.findUnique({ where: { id } })

    if (!testimonial || (!testimonial.approved && !isPrivileged)) {
      return NextResponse.json({ error: 'Testimonial not found' }, { status: 404 })
    }

    return NextResponse.json(testimonial)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch testimonial' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
      'PUT',
      '/api/testimonials/[id]',
      session?.user?.id,
      status
    )
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unauthorized' },
      { status }
    )
  }

  try {
    const { id } = await params
    const body = await request.json()
    const validation = validate(testimonialUpdateSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const data: Record<string, unknown> = {}
    if (d.name !== undefined) data.name = d.name
    if (d.role !== undefined) data.role = d.role || null
    if (d.company !== undefined) data.company = d.company || null
    if (d.content !== undefined) data.content = d.content
    if (d.avatar !== undefined) data.avatar = d.avatar || null
    if (d.rating !== undefined) data.rating = d.rating
    if (d.featured !== undefined) data.featured = d.featured
    if (d.approved !== undefined) data.approved = d.approved

    const testimonial = await prisma.testimonial.update({
      where: { id },
      data,
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/testimonials/[id]',
      checkedSession.user.id,
      200
    )

    return NextResponse.json(testimonial)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/testimonials/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to update testimonial' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
      'DELETE',
      '/api/testimonials/[id]',
      session?.user?.id,
      status
    )
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unauthorized' },
      { status }
    )
  }

  try {
    const { id } = await params
    await prisma.testimonial.delete({ where: { id } })
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/testimonials/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json({ success: true })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/testimonials/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to delete testimonial' }, { status: 500 })
  }
}
