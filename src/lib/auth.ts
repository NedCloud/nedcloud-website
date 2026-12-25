import { betterAuth } from 'better-auth'
import { createAuthMiddleware, isAPIError } from 'better-auth/api'
import { prismaAdapter } from '@better-auth/prisma-adapter'
import { twoFactor } from 'better-auth/plugins'
import { passkey } from '@better-auth/passkey'
import { nextCookies } from 'better-auth/next-js'
import { prisma } from '@/lib/prisma'
import { getClientIp, getUserAgent } from '@/lib/request'
import { logLoginAttempt, logSecurityEvent } from '@/lib/security-logger'

const isProductionRuntime =
  process.env.NODE_ENV === 'production' &&
  process.env.NEXT_PHASE !== 'phase-production-build'

const INSECURE_SECRETS = new Set([
  'replace_with_secure_random_string',
  'build-time-placeholder-secret-32chars',
])

const secret = process.env.BETTER_AUTH_SECRET
const baseURL = process.env.BETTER_AUTH_URL || 'http://localhost:3000'

if (isProductionRuntime) {
  if (!secret || secret.length < 32 || INSECURE_SECRETS.has(secret)) {
    throw new Error(
      'BETTER_AUTH_SECRET must be set to a unique random string (at least 32 characters) in production'
    )
  }
  if (!process.env.BETTER_AUTH_URL) {
    throw new Error('BETTER_AUTH_URL must be set in production')
  }
  const parsedUrl = new URL(process.env.BETTER_AUTH_URL)
  const isLocalHost =
    parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1'
  if (parsedUrl.protocol !== 'https:' && !isLocalHost) {
    throw new Error('BETTER_AUTH_URL must use https:// in production')
  }
}

const rpID = process.env.WEBAUTHN_RP_ID || new URL(baseURL).hostname
const rpName = process.env.WEBAUTHN_RP_NAME || 'Nedcloud Solutions Admin'
const origin = process.env.WEBAUTHN_ORIGIN || new URL(baseURL).origin

const LOGIN_AUDIT_PATHS = new Set([
  '/sign-in/email',
  '/two-factor/verify-totp',
  '/two-factor/verify-backup-code',
  '/passkey/verify-authentication',
])

const SECURITY_AUDIT_PATHS = new Set([
  '/two-factor/enable',
  '/two-factor/disable',
  '/passkey/verify-registration',
  '/passkey/delete-passkey',
  '/change-password',
  '/sign-out',
])

function hasTwoFactorRedirect(returned: unknown): boolean {
  return (
    typeof returned === 'object' &&
    returned !== null &&
    'twoFactorRedirect' in returned &&
    Boolean((returned as { twoFactorRedirect?: unknown }).twoFactorRedirect)
  )
}

export const auth = betterAuth({
  appName: 'Nedcloud Solutions',
  baseURL,
  secret,
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'EDITOR',
        input: false,
      },
    },
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    window: 60,
    max: 60,
    customRules: {
      '/sign-in/email': { window: 60, max: 10 },
      '/two-factor/*': { window: 60, max: 10 },
      '/passkey/*': { window: 60, max: 20 },
      '/change-password': { window: 60, max: 10 },
    },
  },
  advanced: {
    ipAddress: {
      ipAddressHeaders: ['x-real-ip', 'x-forwarded-for'],
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      const isLoginPath = LOGIN_AUDIT_PATHS.has(ctx.path)
      const isSecurityPath = SECURITY_AUDIT_PATHS.has(ctx.path)
      if (!isLoginPath && !isSecurityPath) return

      const ip = getClientIp(ctx.headers)
      const userAgent = getUserAgent(ctx.headers)
      const failed = isAPIError(ctx.context.returned)
      const userId =
        ctx.context.newSession?.user?.id ?? ctx.context.session?.user?.id

      if (!failed && ctx.path === '/sign-in/email' && hasTwoFactorRedirect(ctx.context.returned)) {
        logSecurityEvent({
          type: 'AUTH_EVENT',
          timestamp: new Date(),
          severity: 'LOW',
          ip,
          userAgent,
          userId,
          status: 'PENDING_2FA',
          details: { path: ctx.path },
        })
        return
      }

      const isTotpEnrollmentCheck =
        ctx.path === '/two-factor/verify-totp' && Boolean(ctx.context.session)

      if (isLoginPath && !isTotpEnrollmentCheck) {
        logLoginAttempt(ip, userAgent, !failed, userId)
      } else {
        logSecurityEvent({
          type: 'AUTH_EVENT',
          timestamp: new Date(),
          severity: failed ? 'HIGH' : 'MEDIUM',
          ip,
          userAgent,
          userId,
          status: failed ? 'FAILED' : 'SUCCESS',
          details: { path: ctx.path },
        })
      }
    }),
  },
  plugins: [
    twoFactor({
      issuer: 'Nedcloud Solutions',
    }),
    passkey({
      rpID,
      rpName,
      origin,
      authenticatorSelection: {
        userVerification: 'required',
        residentKey: 'required',
      },
    }),
    nextCookies(),
  ],
})

export type AuthSession = typeof auth.$Infer.Session
export type UserRole = 'ADMIN' | 'EDITOR'

export function requireRole(
  session: AuthSession | null,
  allowedRoles: UserRole[]
): AuthSession {
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  const role = session.user.role as UserRole
  if (!allowedRoles.includes(role)) {
    throw new Error('Forbidden: insufficient role')
  }

  return session
}
