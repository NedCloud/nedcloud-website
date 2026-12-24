import { NextRequest, NextResponse } from 'next/server'
import { compare } from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rateLimit'
import { isLockedOut, recordFailedLogin, recordSuccessfulLogin } from '@/lib/loginLockout'
import { logLoginAttempt } from '@/lib/security-logger'
import {
  PENDING_2FA_COOKIE,
  createPending2FAToken,
  isSecureRequest,
} from '@/lib/auth-proof'
import { getClientIp, getUserAgent } from '@/lib/request'

const authRateLimit = rateLimit('auth')

export async function POST(request: NextRequest) {
  const limitedResponse = await authRateLimit(request)
  if (limitedResponse) return limitedResponse

  const ip = getClientIp(request.headers)
  const userAgent = getUserAgent(request.headers)

  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const emailLockout = isLockedOut(email)
    if (emailLockout.locked) {
      logLoginAttempt(ip, userAgent, false, undefined)
      return NextResponse.json(
        { error: 'Too many failed attempts. Please try again in 30 minutes.', code: 'LOCKED_OUT' },
        { status: 429 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        password: true,
        twoFactorEnabled: true,
      },
    })

    if (!user || !user.password) {
      recordFailedLogin(email)
      logLoginAttempt(ip, userAgent, false, user?.id)
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const passwordValid = await compare(password, user.password)
    if (!passwordValid) {
      recordFailedLogin(email)
      logLoginAttempt(ip, userAgent, false, user.id)
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    recordSuccessfulLogin(email)
    logLoginAttempt(ip, userAgent, true, user.id)

    if (user.twoFactorEnabled) {
      const pendingToken = createPending2FAToken(user.id, user.email, 300)
      const response = NextResponse.json({ status: '2FA_REQUIRED' })
      response.cookies.set(PENDING_2FA_COOKIE, pendingToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: isSecureRequest(request),
        maxAge: 300,
      })
      return response
    }

    return NextResponse.json({ status: 'OK' })
  } catch (error) {
    console.error('Verify credentials error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    )
  }
}
