import { NextRequest, NextResponse } from 'next/server'
import { getRequestSession } from '@/lib/auth-session'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import { validate, updateUserSchema } from '@/lib/validations'
import { getClientIp, getUserAgent } from '@/lib/request'

const apiRateLimit = rateLimit('api')

export async function PATCH(request: NextRequest) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)

  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const validation = validate(updateUserSchema, body)
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.errors },
        { status: 400 }
      )
    }

    const user = await prisma.user.update({
      where: { email: session.user.email },
      data: { name: validation.data.name },
      select: { id: true, name: true, email: true },
    })

    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PATCH',
      '/api/user',
      session.user.id,
      200
    )

    return NextResponse.json(user)
  } catch {
    logAPIRequest(
      getClientIp(request.headers),
      getUserAgent(request.headers),
      'PATCH',
      '/api/user',
      session?.user?.id,
      500
    )
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}