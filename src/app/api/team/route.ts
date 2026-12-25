import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, teamMemberSchema } from '@/lib/validations'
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

    const isPrivileged =
      session?.user?.role === 'ADMIN' || session?.user?.role === 'EDITOR'

    const team = await prisma.teamMember.findMany({
      where: all ? {} : { published: true },
      orderBy: { order: 'asc' },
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
        ...(isPrivileged ? { createdAt: true, updatedAt: true } : {}),
      },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/team',
      session?.user?.id,
      200
    )

    const response = NextResponse.json(team)
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    response.headers.set('Pragma', 'no-cache')
    response.headers.set('Expires', '0')
    return response
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch team members' },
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
      '/api/team',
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
    const validation = validate(teamMemberSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const member = await prisma.teamMember.create({
      data: {
        name: d.name,
        role: d.role,
        bio: d.bio || null,
        image: d.image || null,
        email: d.email || null,
        linkedin: d.linkedin || null,
        github: d.github || null,
        twitter: d.twitter || null,
        order: d.order || 0,
        published: d.published || false,
      },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/team',
      checkedSession.user.id,
      201
    )

    return NextResponse.json(member, { status: 201 })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/team',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to create team member' },
      { status: 500 }
    )
  }
}