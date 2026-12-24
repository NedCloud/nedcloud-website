import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { validate, contactStatusSchema } from '@/lib/validations'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { getClientIp, getUserAgent } from '@/lib/request'

const apiRateLimit = rateLimit('api')

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)

  let checkedSession
  try {
    checkedSession = requireRole(session, ['ADMIN'])
  } catch (error) {
    const status = error instanceof Error && error.message === 'Forbidden: insufficient role' ? 403 : 401
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/contact/[id]',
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
    const contact = await prisma.contactSubmission.findUnique({ where: { id } })
    
    if (!contact) {
      return NextResponse.json({ error: 'Contact not found' }, { status: 404 })
    }
    
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/contact/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json(contact)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'GET',
      '/api/contact/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to fetch contact' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)

  let checkedSession
  try {
    checkedSession = requireRole(session, ['ADMIN'])
  } catch (error) {
    const status = error instanceof Error && error.message === 'Forbidden: insufficient role' ? 403 : 401
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PATCH',
      '/api/contact/[id]',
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

    const validation = validate(contactStatusSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Validation failed', details: validation.errors }, { status: 400 })
    }

    const contact = await prisma.contactSubmission.update({
      where: { id },
      data: { status: validation.data.status },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PATCH',
      '/api/contact/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json(contact)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PATCH',
      '/api/contact/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to update contact' }, { status: 500 })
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
    checkedSession = requireRole(session, ['ADMIN'])
  } catch (error) {
    const status = error instanceof Error && error.message === 'Forbidden: insufficient role' ? 403 : 401
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/contact/[id]',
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
    await prisma.contactSubmission.delete({ where: { id } })
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/contact/[id]',
      checkedSession.user.id,
      200
    )
    return NextResponse.json({ success: true })
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'DELETE',
      '/api/contact/[id]',
      checkedSession.user.id,
      500
    )
    return NextResponse.json({ error: 'Failed to delete contact' }, { status: 500 })
  }
}