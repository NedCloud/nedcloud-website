export function getClientIp(headers?: Headers | null): string {
  if (!headers) return 'unknown'

  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) {
    return realIp.slice(0, 64)
  }

  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) {
      return first.slice(0, 64)
    }
  }

  return 'unknown'
}

export function getUserAgent(headers?: Headers | null): string {
  return headers?.get('user-agent')?.slice(0, 512) || 'unknown'
}
