import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyTOTP, verifyBackupCode, decryptSecret } from '@/lib/totp'
import { rateLimit } from '@/lib/rateLimit'
import { isLockedOut, recordFailedLogin, recordSuccessfulLogin } from '@/lib/loginLockout'
import { logLoginAttempt } from '@/lib/security-logger'
import {
  PENDING_2FA_COOKIE,
  createAuthProof,
  getCookieFromHeader,
  verifyPending2FAToken,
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
    const token = typeof body?.token === 'string' ? body.token.trim() : ''

    if (!email || !token) {
      return NextResponse.json(
        { error: 'Email and token are required' },
        { status: 400 }
      )
    }

    const pendingToken = getCookieFromHeader(request.headers.get('cookie'), PENDING_2FA_COOKIE)
    const pending = verifyPending2FAToken(pendingToken)

    if (!pending || pending.email !== email) {
      logLoginAttempt(ip, userAgent, false, undefined)
      return NextResponse.json(
        { error: 'Verification session expired. Please sign in again.' },
        { status: 401 }
      )
    }

    const lockoutKey = `2fa:${pending.userId}`
    const lockout = isLockedOut(lockoutKey)
    if (lockout.locked) {
      logLoginAttempt(ip, userAgent, false, pending.userId)
      return NextResponse.json(
        { error: 'Too many failed attempts. Please try again later.' },
        { status: 429 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: pending.userId },
      select: {
        id: true,
        email: true,
        twoFactorEnabled: true,
        twoFactorSecret: true,
        twoFactorBackupCodes: true,
      },
    })

    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      recordFailedLogin(lockoutKey)
      logLoginAttempt(ip, userAgent, false, pending.userId)
      return NextResponse.json({ valid: false }, { status: 401 })
    }

    const decryptedSecret = decryptSecret(user.twoFactorSecret)
    const isValidTOTP = verifyTOTP(token, decryptedSecret)

    if (isValidTOTP) {
      recordSuccessfulLogin(lockoutKey)
      const authProof = await createAuthProof(user.id, 'totp-proof', 60)
      logLoginAttempt(ip, userAgent, true, user.id)
      return NextResponse.json({
        valid: true,
        authProof,
        user: { id: user.id },
      })
    }

    if (user.twoFactorBackupCodes && user.twoFactorBackupCodes.length > 0) {
      const { valid, remainingCodes } = verifyBackupCode(
        token,
        user.twoFactorBackupCodes
      )

      if (valid) {
        await prisma.user.update({
          where: { id: user.id },
          data: { twoFactorBackupCodes: remainingCodes },
        })
        recordSuccessfulLogin(lockoutKey)
        const authProof = await createAuthProof(user.id, 'totp-proof', 60)
        logLoginAttempt(ip, userAgent, true, user.id)
        return NextResponse.json({
          valid: true,
          authProof,
          user: { id: user.id },
        })
      }
    }

    recordFailedLogin(lockoutKey)
    logLoginAttempt(ip, userAgent, false, user.id)
    return NextResponse.json({ valid: false }, { status: 401 })
  } catch (error) {
    console.error('2FA login verify error:', error)
    return NextResponse.json(
      { error: 'Failed to verify 2FA' },
      { status: 500 }
    )
  }
}
