import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { getRequestSession } from '@/lib/auth-session'
import { validate, contactSubmissionSchema } from '@/lib/validations'
import { rateLimit } from '@/lib/rateLimit'
import { getClientIp, getUserAgent } from '@/lib/request'
import { logAPIRequest, logFormSubmission } from '@/lib/security-logger'

const apiRateLimit = rateLimit('api')
const contactRateLimit = rateLimit('contact')
const MIN_FORM_TIME_MS = 2000

export async function GET(request: NextRequest) {
  const limitedResponse = await apiRateLimit(request)
  if (limitedResponse) return limitedResponse

  const session = await getRequestSession(request)
  const clientIp = getClientIp(request.headers)
  const userAgent = getUserAgent(request.headers)

  let checkedSession
  try {
    checkedSession = requireRole(session, ['ADMIN'])
  } catch (error) {
    const status = error instanceof Error && error.message === 'Forbidden: insufficient role' ? 403 : 401
    logAPIRequest(clientIp, userAgent, 'GET', '/api/contact', session?.user?.id, status)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unauthorized' },
      { status }
    )
  }

  try {
    const contacts = await prisma.contactSubmission.findMany({
      orderBy: { createdAt: 'desc' },
    })

    logAPIRequest(clientIp, userAgent, 'GET', '/api/contact', checkedSession.user.id, 200)

    const response = NextResponse.json(contacts)
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    response.headers.set('Pragma', 'no-cache')
    response.headers.set('Expires', '0')
    return response
  } catch {
    logAPIRequest(clientIp, userAgent, 'GET', '/api/contact', checkedSession.user.id, 500)
    return NextResponse.json(
      { error: 'Failed to fetch contacts' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  const limitedResponse = await contactRateLimit(request)
  if (limitedResponse) return limitedResponse

  const clientIp = getClientIp(request.headers)
  const userAgent = getUserAgent(request.headers)

  try {
    const body = await request.json()

    const validation = validate(contactSubmissionSchema, body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Validation failed', details: validation.errors }, { status: 400 })
    }

    if (validation.data._hp) {
      logFormSubmission(clientIp, userAgent, 'Contact Form (honeypot)', {
        name: validation.data.name,
        email: validation.data.email,
      })
      return NextResponse.json({ success: true }, { status: 201 })
    }

    let elapsedMs = validation.data._elapsedMs
    if (elapsedMs === undefined && validation.data._ts) {
      const formLoadTime = parseInt(validation.data._ts, 10)
      if (!Number.isNaN(formLoadTime)) {
        const diff = Date.now() - formLoadTime
        if (diff >= 0) {
          elapsedMs = diff
        }
      }
    }

    if (elapsedMs !== undefined && elapsedMs < MIN_FORM_TIME_MS) {
      logFormSubmission(clientIp, userAgent, 'Contact Form (fast submission)', {
        name: validation.data.name,
        email: validation.data.email,
        elapsedMs,
      })
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { _hp, _ts, _elapsedMs, ...contactData } = validation.data

    logFormSubmission(clientIp, userAgent, 'Contact Form', {
      name: validation.data.name,
      email: validation.data.email,
    })

    const contact = await prisma.contactSubmission.create({
      data: contactData,
    })

    logAPIRequest(clientIp, userAgent, 'POST', '/api/contact', undefined, 201)

    return NextResponse.json(contact, { status: 201 })
  } catch {
    return NextResponse.json(
      { error: 'Failed to create contact submission' },
      { status: 500 }
    )
  }
}