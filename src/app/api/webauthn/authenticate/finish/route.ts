import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuthenticationResponse, getWebAuthnConfig } from '@/lib/webauthn'
import { consumeChallenge } from '@/lib/webauthn-challenge'
import { rateLimit } from '@/lib/rateLimit'
import { logAPIRequest } from '@/lib/security-logger'
import {
  PENDING_2FA_COOKIE,
  createAuthProof,
  getCookieFromHeader,
  verifyPending2FAToken,
} from '@/lib/auth-proof'
import { getClientIp, getUserAgent } from '@/lib/request'
import type { AuthenticationResponseJSON, AuthenticatorTransportFuture } from '@simplewebauthn/types'

const authRateLimit = rateLimit('auth')

export async function POST(request: NextRequest) {
  const limitedResponse = await authRateLimit(request)
  if (limitedResponse) return limitedResponse

  const ip = getClientIp(request.headers)
  const userAgent = getUserAgent(request.headers)

  try {
    const pendingToken = getCookieFromHeader(request.headers.get('cookie'), PENDING_2FA_COOKIE)
    const pending = verifyPending2FAToken(pendingToken)

    if (!pending) {
      logAPIRequest(ip, userAgent, 'POST', '/api/webauthn/authenticate/finish', undefined, 401)
      return NextResponse.json(
        { error: 'Verification session expired. Please sign in again.' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { challenge, response } = body

    if (!challenge || !response || typeof challenge !== 'string') {
      return NextResponse.json(
        { error: 'Challenge and response are required' },
        { status: 400 }
      )
    }

    const challengeRow = await consumeChallenge(
      challenge,
      'authentication',
      pending.userId
    )

    if (!challengeRow.userId || challengeRow.userId !== pending.userId) {
      return NextResponse.json(
        { error: 'Invalid authentication' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: pending.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid authentication' },
        { status: 400 }
      )
    }

    const credentials = await prisma.webAuthnCredential.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        credentialId: true,
        publicKey: true,
        counter: true,
        transports: true,
      },
    })

    const credential = credentials.find(
      c => c.credentialId === (response as AuthenticationResponseJSON).id
    )

    if (!credential) {
      return NextResponse.json(
        { error: 'Invalid authentication' },
        { status: 400 }
      )
    }

    const { origin, rpID } = getWebAuthnConfig()

    const result = await verifyAuthenticationResponse(
      response as AuthenticationResponseJSON,
      challenge,
      origin,
      rpID,
      {
        credentialID: credential.credentialId,
        credentialPublicKey: Buffer.from(credential.publicKey),
        counter: credential.counter,
        transports: credential.transports as AuthenticatorTransportFuture[],
      }
    )

    if (!result.verified) {
      return NextResponse.json(
        { error: 'Invalid authentication response' },
        { status: 400 }
      )
    }

    await prisma.webAuthnCredential.update({
      where: { id: credential.id },
      data: {
        counter: result.newCounter,
        lastUsedAt: new Date(),
      },
    })

    const authProof = await createAuthProof(user.id, 'webauthn-proof', 60)

    logAPIRequest(ip, userAgent, 'POST', '/api/webauthn/authenticate/finish', user.id, 200)

    return NextResponse.json({
      valid: true,
      authProof,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      challengeId: challengeRow.id,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'Challenge not found or expired') {
      return NextResponse.json(
        { error: 'Invalid or expired authentication challenge' },
        { status: 400 }
      )
    }
    console.error('WebAuthn authenticate finish error:', error)
    return NextResponse.json(
      { error: 'Failed to finish WebAuthn authentication' },
      { status: 500 }
    )
  }
}
