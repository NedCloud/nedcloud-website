import { betterAuth } from 'better-auth'
import { prismaAdapter } from '@better-auth/prisma-adapter'
import { twoFactor } from 'better-auth/plugins'
import { passkey } from '@better-auth/passkey'
import { nextCookies } from 'better-auth/next-js'
import { prisma } from '@/lib/prisma'

const baseURL = process.env.BETTER_AUTH_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000'
const secret = process.env.BETTER_AUTH_SECRET || process.env.NEXTAUTH_SECRET

const rpID = process.env.WEBAUTHN_RP_ID || new URL(baseURL).hostname
const rpName = process.env.WEBAUTHN_RP_NAME || 'Nedcloud Solutions Admin'
const origin = process.env.WEBAUTHN_ORIGIN || new URL(baseURL).origin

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
        defaultValue: 'ADMIN',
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
        residentKey: 'preferred',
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
