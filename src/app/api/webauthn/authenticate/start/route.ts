import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { generateAuthenticationOptions, getWebAuthnConfig } from '@/lib/webauthn'
import { createChallenge } from '@/lib/webauthn-challenge'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import {
  PENDING_2FA_COOKIE,
  getCookieFromHeader,
  verifyPending2FAToken,
} from '@/lib/auth-proof'
import { getClientIp, getUserAgent } from '@/lib/request'
import type { AuthenticatorTransportFuture, PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/types'

const authRateLimit = rateLimit('auth')

export async function POST(request: NextRequest) {
  const limitedResponse = await authRateLimit(request)
  if (limitedResponse) return limitedResponse

  const ip = getClientIp(request.headers)
  const userAgent = getUserAgent(request.headers)

  try {
    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim() : ''

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    const pendingToken = getCookieFromHeader(request.headers.get('cookie'), PENDING_2FA_COOKIE)
    const pending = verifyPending2FAToken(pendingToken)

    if (!pending || pending.email !== email) {
      logAPIRequest(ip, userAgent, 'POST', '/api/webauthn/authenticate/start', undefined, 401)
      return NextResponse.json(
        { error: 'Verification session expired. Please sign in again.' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: pending.userId },
      select: { id: true, twoFactorSecret: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Verification session expired. Please sign in again.' },
        { status: 401 }
      )
    }

    getWebAuthnConfig()

    const hasTotp = user.twoFactorSecret !== null

    let options: PublicKeyCredentialRequestOptionsJSON | null = null
    let hasCredentials = false

    const credentials = await prisma.webAuthnCredential.findMany({
      where: { userId: user.id },
      select: {
        credentialId: true,
        publicKey: true,
        counter: true,
        transports: true,
      },
    })

    if (credentials.length > 0) {
      hasCredentials = true
      const challengeResult = await createChallenge({
        userId: user.id,
        purpose: 'authentication',
        ttlSeconds: 300,
      })

      options = await generateAuthenticationOptions(
        challengeResult.challenge,
        credentials.map(credential => ({
          credentialID: credential.credentialId,
          credentialPublicKey: Buffer.from(credential.publicKey),
          counter: credential.counter,
          transports: credential.transports.length > 0
            ? (credential.transports as AuthenticatorTransportFuture[])
            : undefined,
        }))
      )
    }

    logAPIRequest(ip, userAgent, 'POST', '/api/webauthn/authenticate/start', user.id, 200)

    return NextResponse.json({ options, hasCredentials, hasTotp }, { status: 200 })
  } catch (error) {
    console.error('WebAuthn authenticate start error:', error)
    return NextResponse.json(
      { error: 'Failed to start WebAuthn authentication' },
      { status: 500 }
    )
  }
}
