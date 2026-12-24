import * as crypto from 'crypto'
import { prisma } from '@/lib/prisma'
import { consumeChallenge } from '@/lib/webauthn-challenge'

export const PENDING_2FA_COOKIE = 'nedcloud_2fa_pending'

type ProofPurpose = 'totp-proof' | 'webauthn-proof'

interface Pending2FAPayload {
  userId: string
  email: string
  purpose: 'pending-2fa'
  exp: number
}

interface AuthProofPayload {
  userId: string
  purpose: ProofPurpose
  nonce: string
  exp: number
}

function getSigningKey(): Buffer {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET environment variable is required')
  }
  return crypto.createHash('sha256').update(`nedcloud-auth-proof:${secret}`).digest()
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningKey())
    .update(encodedPayload)
    .digest('base64url')
}

function verifySignature(encodedPayload: string, signature: string): boolean {
  const expected = signPayload(encodedPayload)
  const expectedBuf = Buffer.from(expected, 'utf8')
  const providedBuf = Buffer.from(signature, 'utf8')

  if (expectedBuf.length !== providedBuf.length) {
    return false
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf)
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function getCookieFromHeader(
  cookieHeader: string | null | undefined,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined

  const prefix = `${name}=`
  const parts = cookieHeader.split(';')
  for (const part of parts) {
    const trimmed = part.trim()
    if (trimmed.startsWith(prefix)) {
      const value = trimmed.slice(prefix.length)
      try {
        return decodeURIComponent(value)
      } catch {
        return value
      }
    }
  }

  return undefined
}

export function createPending2FAToken(
  userId: string,
  email: string,
  ttlSeconds = 300
): string {
  const payload: Pending2FAPayload = {
    userId,
    email,
    purpose: 'pending-2fa',
    exp: Date.now() + ttlSeconds * 1000,
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  return `${encoded}.${signPayload(encoded)}`
}

export function verifyPending2FAToken(
  token: string | undefined
): { userId: string; email: string } | null {
  if (!token) return null

  const parts = token.split('.')
  if (parts.length !== 2) return null

  const [encoded, signature] = parts
  if (!encoded || !signature) return null

  try {
    if (!verifySignature(encoded, signature)) {
      return null
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<Pending2FAPayload>

    if (
      decoded.purpose !== 'pending-2fa' ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return null
    }

    return { userId: decoded.userId, email: decoded.email }
  } catch {
    return null
  }
}

export function isSecureRequest(request: Request): boolean {
  const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim()
  if (forwardedProto) {
    return forwardedProto === 'https'
  }
  if (request.url.startsWith('https://')) {
    return true
  }
  return false
}

export async function createAuthProof(
  userId: string,
  purpose: ProofPurpose,
  ttlSeconds = 60
): Promise<string> {
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000)
  const payload: AuthProofPayload = {
    userId,
    purpose,
    nonce: crypto.randomBytes(24).toString('base64url'),
    exp: expiresAt.getTime(),
  }

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const token = `${encoded}.${signPayload(encoded)}`

  await prisma.webAuthnChallenge.create({
    data: {
      userId,
      challenge: hashToken(token),
      purpose,
      expiresAt,
    },
  })

  return token
}

export async function consumeAuthProof(
  token: string | undefined,
  userId: string,
  purpose: ProofPurpose
): Promise<boolean> {
  if (!token) return false

  const parts = token.split('.')
  if (parts.length !== 2) return false

  const [encoded, signature] = parts
  if (!encoded || !signature) return false

  try {
    if (!verifySignature(encoded, signature)) {
      return false
    }

    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<AuthProofPayload>

    if (
      decoded.purpose !== purpose ||
      decoded.userId !== userId ||
      typeof decoded.exp !== 'number' ||
      decoded.exp <= Date.now()
    ) {
      return false
    }

    await consumeChallenge(hashToken(token), purpose, userId)
    return true
  } catch {
    return false
  }
}
