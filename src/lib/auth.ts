import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { prisma } from '@/lib/prisma'
import { compare } from 'bcryptjs'
import type { DefaultSession, Session } from 'next-auth'
import { CredentialsSignin } from '@auth/core/errors'
import { logLoginAttempt } from '@/lib/security-logger'
import { isLockedOut, recordFailedLogin, recordSuccessfulLogin } from '@/lib/loginLockout'
import {
  PENDING_2FA_COOKIE,
  consumeAuthProof,
  getCookieFromHeader,
  verifyPending2FAToken,
} from '@/lib/auth-proof'
import { getClientIp, getUserAgent } from '@/lib/request'

/** Thrown from the credentials authorize callback when 2FA is required. */
class TwoFactorRequired extends CredentialsSignin {
  code = '2FA_REQUIRED'
}

/** Thrown from the credentials authorize callback when the account is locked out. */
class LockedOutError extends CredentialsSignin {
  code = 'LOCKED_OUT'
}

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: 'ADMIN' | 'EDITOR'
    } & DefaultSession['user']
  }
}

export function requireRole(
  session: Session | null,
  allowedRoles: Array<'ADMIN' | 'EDITOR'>
): Session {
  if (!session?.user) {
    throw new Error('Unauthorized')
  }

  if (!allowedRoles.includes(session.user.role)) {
    throw new Error('Forbidden: insufficient role')
  }

  return session
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: 'jwt' },
  trustHost: true,
  pages: {
    signIn: '/admin/login',
  },
  providers: [
    Credentials({
      id: 'credentials',
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, request) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        const email = credentials.email as string
        const ip = getClientIp(request?.headers)
        const userAgent = getUserAgent(request?.headers)

        const emailLockout = isLockedOut(email)
        if (emailLockout.locked) {
          logLoginAttempt(ip, userAgent, false, undefined)
          const error = new LockedOutError()
          error.cause = { remainingSeconds: emailLockout.remainingSeconds }
          throw error
        }

        const user = await prisma.user.findUnique({
          where: { email },
        })

        if (!user || !user.password) {
          recordFailedLogin(email)
          logLoginAttempt(ip, userAgent, false, user?.id)
          return null
        }

        const passwordValid = await compare(
          credentials.password as string,
          user.password as string
        )

        if (!passwordValid) {
          recordFailedLogin(email)
          logLoginAttempt(ip, userAgent, false, user.id)
          return null
        }

        recordSuccessfulLogin(email)
        logLoginAttempt(ip, userAgent, true, user.id)

        if (user.twoFactorEnabled) {
          throw new TwoFactorRequired()
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      },
    }),
    Credentials({
      id: 'credentials-2fa',
      name: 'credentials-2fa',
      credentials: {
        userId: { label: 'User ID', type: 'text' },
        authProof: { label: 'Auth Proof', type: 'text' },
      },
      async authorize(credentials, request) {
        if (!credentials?.userId || !credentials?.authProof) {
          return null
        }

        const userId = credentials.userId as string
        const authProof = credentials.authProof as string
        const ip = getClientIp(request?.headers)
        const userAgent = getUserAgent(request?.headers)

        const pendingToken = getCookieFromHeader(
          request?.headers?.get('cookie'),
          PENDING_2FA_COOKIE
        )
        const pending = verifyPending2FAToken(pendingToken)
        if (!pending || pending.userId !== userId) {
          logLoginAttempt(ip, userAgent, false, userId)
          return null
        }

        const proofValid = await consumeAuthProof(authProof, userId, 'totp-proof')
        if (!proofValid) {
          logLoginAttempt(ip, userAgent, false, userId)
          return null
        }

        const user = await prisma.user.findUnique({
          where: { id: userId },
        })

        if (!user || !user.twoFactorEnabled) {
          logLoginAttempt(ip, userAgent, false, userId)
          return null
        }

        logLoginAttempt(ip, userAgent, true, userId)

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      },
    }),
    Credentials({
      id: 'credentials-webauthn',
      name: 'credentials-webauthn',
      credentials: {
        userId: { label: 'User ID', type: 'text' },
        authProof: { label: 'Auth Proof', type: 'text' },
      },
      async authorize(credentials, request) {
        if (!credentials?.userId || !credentials?.authProof) {
          return null
        }

        const userId = credentials.userId as string
        const authProof = credentials.authProof as string
        const ip = getClientIp(request?.headers)
        const userAgent = getUserAgent(request?.headers)

        const pendingToken = getCookieFromHeader(
          request?.headers?.get('cookie'),
          PENDING_2FA_COOKIE
        )
        const pending = verifyPending2FAToken(pendingToken)
        if (!pending || pending.userId !== userId) {
          logLoginAttempt(ip, userAgent, false, userId)
          return null
        }

        const proofValid = await consumeAuthProof(authProof, userId, 'webauthn-proof')
        if (!proofValid) {
          logLoginAttempt(ip, userAgent, false, userId)
          return null
        }

        const user = await prisma.user.findUnique({
          where: { id: userId },
        })

        if (!user) {
          logLoginAttempt(ip, userAgent, false, userId)
          return null
        }

        logLoginAttempt(ip, userAgent, true, userId)

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as 'ADMIN' | 'EDITOR'
      }
      return session
    },
  },
})
