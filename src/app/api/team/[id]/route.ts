import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, teamMemberUpdateSchema } from '@/lib/validations'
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
    const member = await prisma.teamMember.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        role: true,
        bio: true,
        image: true,
        email: isPrivileged,
        linkedin: true,
        github: true,
        twitter: true,
        order: true,
        published: true,
        createdAt: isPrivileged,
        updatedAt: isPrivileged,
      },
    })

    if (!member || (!member.published && !isPrivileged)) {
      return NextResponse.json({ error: 'Team member not found' }, { status: 404 })
    }

    return NextResponse.json(member)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch team member' }, { status: 500 })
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
      '/api/team/[id]',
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
    const validation = validate(teamMemberUpdateSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const data: Record<string, unknown> = {}
    if (d.name !== undefined) data.name = d.name
    if (d.role !== undefined) data.role = d.role
    if (d.bio !== undefined) data.bio = d.bio || null
    if (d.image !== undefined) data.image = d.image || null
    if (d.email !== undefined) data.email = d.email || null
    if (d.linkedin !== undefined) data.linkedin = d.linkedin || null
    if (d.github !== undefined) data.github = d.github || null
    if (d.twitter !== undefined) data.twitter = d.twitter || null
    if (d.order !== undefined) data.order = d.order
    if (d.published !== undefined) data.published = d.published

    const member = await prisma.teamMember.update({
      where: { id },
      data,
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/team/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json(member)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/team/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to update team member' }, { status: 500 })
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
      '/api/team/[id]',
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
    await prisma.teamMember.delete({ where: { id } })
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/team/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json({ success: true })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/team/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to delete team member' }, { status: 500 })
  }
}
