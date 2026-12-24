import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, projectUpdateSchema } from '@/lib/validations'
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
    const project = await prisma.project.findUnique({
      where: { id },
      include: { author: { select: { name: true } } },
    })

    if (!project || (!project.published && !isPrivileged)) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    return NextResponse.json(project)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch project' }, { status: 500 })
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
      '/api/projects/[id]',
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
    const validation = validate(projectUpdateSchema, body)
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
    if (d.image !== undefined) data.image = d.image || null
    if (d.technologies !== undefined) data.technologies = d.technologies
    if (d.url !== undefined) data.url = d.url || null
    if (d.github !== undefined) data.github = d.github || null
    if (d.featured !== undefined) data.featured = d.featured
    if (d.published !== undefined) data.published = d.published
    if (d.startDate !== undefined) data.startDate = d.startDate ? new Date(d.startDate) : null
    if (d.endDate !== undefined) data.endDate = d.endDate ? new Date(d.endDate) : null
    if (d.serviceId !== undefined) data.serviceId = d.serviceId || null

    const project = await prisma.project.update({
      where: { id },
      data,
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/projects/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json(project)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/projects/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 })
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
      '/api/projects/[id]',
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
    await prisma.project.delete({ where: { id } })
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/projects/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json({ success: true })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/projects/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 })
  }
}
