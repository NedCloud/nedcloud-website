import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, projectSchema } from '@/lib/validations'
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

    const projects = await prisma.project.findMany({
      where: all ? {} : { published: true },
      orderBy: { createdAt: 'desc' },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/projects',
      session?.user?.id,
      200
    )

    const response = NextResponse.json(projects)
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    response.headers.set('Pragma', 'no-cache')
    response.headers.set('Expires', '0')
    return response
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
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
      '/api/projects',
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
    const validation = validate(projectSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const d = validation.data
    const project = await prisma.project.create({
      data: {
        title: d.title,
        slug: d.slug,
        description: d.description,
        content: d.content || '',
        image: d.image || null,
        technologies: d.technologies || [],
        url: d.url || null,
        github: d.github || null,
        featured: d.featured || false,
        published: d.published || false,
        startDate: d.startDate ? new Date(d.startDate) : null,
        endDate: d.endDate ? new Date(d.endDate) : null,
        authorId: checkedSession.user.id,
        serviceId: d.serviceId || null,
      },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/projects',
      checkedSession.user.id,
      201
    )

    return NextResponse.json(project, { status: 201 })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/projects',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    )
  }
}