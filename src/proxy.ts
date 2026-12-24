import { NextRequest, NextResponse } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'

export function proxy(req: NextRequest) {
  const isAdminRoute = req.nextUrl.pathname.startsWith('/admin')
  const isLoginPage = req.nextUrl.pathname === '/admin/login'
  const isVerify2FA = req.nextUrl.pathname === '/admin/verify-2fa'

  const sessionCookie = getSessionCookie(req)

  if (isAdminRoute && !isLoginPage && !isVerify2FA && !sessionCookie) {
    return NextResponse.redirect(new URL('/admin/login', req.url))
  }

  const response = NextResponse.next()

  if (isAdminRoute) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  }

  return response
}

export const config = {
  matcher: ['/admin/:path*'],
}
