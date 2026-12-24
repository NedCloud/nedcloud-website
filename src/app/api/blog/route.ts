import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, postSchema } from '@/lib/validations'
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

    const posts = await prisma.post.findMany({
      where: all ? {} : { published: true },
      orderBy: { createdAt: 'desc' },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/blog',
      session?.user?.id,
      200
    )

    const response = NextResponse.json(posts)
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    response.headers.set('Pragma', 'no-cache')
    response.headers.set('Expires', '0')
    return response
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch posts' },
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
      '/api/blog',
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
    const validation = validate(postSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const post = await prisma.post.create({
      data: {
        title: validation.data.title,
        slug: validation.data.slug,
        excerpt: validation.data.excerpt || null,
        content: validation.data.content,
        coverImage: validation.data.coverImage || null,
        tags: validation.data.tags || [],
        featured: validation.data.featured || false,
        published: validation.data.published || false,
        publishedAt: validation.data.published ? new Date() : null,
        authorId: checkedSession.user.id,
      },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/blog',
      checkedSession.user.id,
      201
    )

    return NextResponse.json(post, { status: 201 })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'POST',
      '/api/blog',
      checkedSession.user.id,
      500
    )
    return NextResponse.json(
      { error: 'Failed to create post' },
      { status: 500 }
    )
  }
}