import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, postUpdateSchema } from '@/lib/validations'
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
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: isPrivileged ? { id: true, name: true } : { name: true },
        },
      },
    })

    if (!post || (!post.published && !isPrivileged)) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    return NextResponse.json(post)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch post' }, { status: 500 })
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
      '/api/blog/[id]',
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
    const validation = validate(postUpdateSchema, body)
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
    if (d.excerpt !== undefined) data.excerpt = d.excerpt || null
    if (d.content !== undefined) data.content = d.content
    if (d.coverImage !== undefined) data.coverImage = d.coverImage || null
    if (d.tags !== undefined) data.tags = d.tags
    if (d.featured !== undefined) data.featured = d.featured
    if (d.published !== undefined) {
      data.published = d.published
      data.publishedAt = d.published
        ? (d.publishedAt ? new Date(d.publishedAt) : new Date())
        : null
    } else if (d.publishedAt !== undefined) {
      data.publishedAt = d.publishedAt ? new Date(d.publishedAt) : null
    }

    const post = await prisma.post.update({
      where: { id },
      data,
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/blog/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json(post)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PUT',
      '/api/blog/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 })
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
      '/api/blog/[id]',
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
    await prisma.post.delete({ where: { id } })
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/blog/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json({ success: true })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/blog/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 })
  }
}
