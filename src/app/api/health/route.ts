import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  let isHealthy = false

  try {
    await prisma.$queryRaw`SELECT 1`
    isHealthy = true
  } catch {
    isHealthy = false
  }

  return NextResponse.json(
    { status: isHealthy ? 'healthy' : 'unhealthy' },
    { status: isHealthy ? 200 : 503 }
  )
}
