import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, serviceUpdateSchema } from '@/lib/validations'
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
    const service = await prisma.service.findUnique({
      where: { id },
    })

    if (!service || (!service.published && !isPrivileged)) {
      return NextResponse.json({ error: 'Service not found' }, { status: 404 })
    }

    return NextResponse.json(service)
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch service' },
      { status: 500 }
    )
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
      '/api/services/[id]',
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
    const validation = validate(serviceUpdateSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const data: Record<string, unknown> = {}
    if (d.title !== undefined) data.title = d.title
    if (d.slug !== undefined) data.slug = d.slug
    if (d.description !== undefined) data.description = d.description
    if (d.content !== undefined) data.content = d.content || ''
    if (d.icon !== undefined) data.icon = d.icon || null
    if (d.features !== undefined) data.features = d.features
    if (d.order !== undefined) data.order = d.order
    if (d.published !== undefined) data.published = d.published

    const service = await prisma.service.update({
      where: { id },
      data,
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/services/[id]',
      checkedSession.user.id,
      200
    )

    return NextResponse.json(service)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/services/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to update service' },
      { status: 500 }
    )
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
      '/api/services/[id]',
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
    await prisma.service.delete({
      where: { id },
    })
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/services/[id]',
      checkedSession.user.id,
      200
    )

    return NextResponse.json({ success: true })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/services/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to delete service' },
      { status: 500 }
    )
  }
}
