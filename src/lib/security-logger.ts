import fs from 'fs/promises'
import path from 'path'

const logsDir = process.env.SECURITY_LOG_DIR || path.join(process.cwd(), 'logs')
const securityLogPath = path.join(logsDir, 'security.log')
const rotatedLogPath = path.join(logsDir, 'security.log.1')
const MAX_LOG_BYTES = 10 * 1024 * 1024
const MAX_QUEUED_EVENTS = 500

let writeQueue: Promise<void> = Promise.resolve()
let pendingWrites = 0
let logPermsEnsured = false

async function ensureLogsDirectory() {
  try {
    await fs.access(logsDir)
  } catch {
    await fs.mkdir(logsDir, { recursive: true, mode: 0o750 })
  }
}

async function rotateLogIfNeeded() {
  try {
    const stat = await fs.stat(securityLogPath)
    if (stat.size >= MAX_LOG_BYTES) {
      await fs.rename(securityLogPath, rotatedLogPath)
      await fs.chmod(rotatedLogPath, 0o640).catch(() => undefined)
      logPermsEnsured = false
    }
  } catch {
    // Best-effort rotation check (e.g. file not created yet)
  }
}

interface SecurityEvent {
  type: string
  timestamp: Date
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  ip: string
  userAgent?: string
  userId?: string
  status?: string
  details?: Record<string, unknown>
}

function executeLogSecurityEvent(event: SecurityEvent) {
  if (pendingWrites >= MAX_QUEUED_EVENTS) {
    return Promise.resolve()
  }
  pendingWrites++
  writeQueue = writeQueue.then(async () => {
    try {
      await ensureLogsDirectory()
      await rotateLogIfNeeded()
      const eventString = JSON.stringify(event, null, 2) + '\n\n'
      await fs.appendFile(securityLogPath, eventString, { mode: 0o640 })
      if (!logPermsEnsured) {
        await fs.chmod(securityLogPath, 0o640)
        logPermsEnsured = true
      }
    } catch (error) {
      console.error('Failed to log security event:', error)
    } finally {
      pendingWrites--
    }
  })
  return writeQueue
}

function executeLogLoginAttempt(ip: string, userAgent: string, isSuccess: boolean, userId?: string) {
  const timestamp = new Date()
  const severity = isSuccess ? 'LOW' as const : 'HIGH' as const
  const event = {
    type: isSuccess ? 'SUCCESSFUL_LOGIN' : 'FAILED_LOGIN',
    timestamp,
    severity,
    ip,
    userAgent,
    userId,
    status: isSuccess ? 'SUCCESS' : 'FAILED'
  }
  executeLogSecurityEvent(event)
}

function executeLogPageVisit(ip: string, userAgent: string, pagePath: string, userId?: string) {
  const timestamp = new Date()
  const event = {
    type: 'PAGE_VISIT',
    timestamp,
    severity: 'LOW' as const,
    ip,
    userAgent,
    userId,
    details: {
      path: pagePath,
    }
  }
  executeLogSecurityEvent(event)
}

function executeLogFormSubmission(ip: string, userAgent: string, formName: string, data: Record<string, unknown>, userId?: string) {
  const timestamp = new Date()
  const event = {
    type: 'FORM_SUBMISSION',
    timestamp,
    severity: 'MEDIUM' as const,
    ip,
    userAgent,
    userId,
    details: {
      formName,
      data,
    }
  }
  executeLogSecurityEvent(event)
}

function executeLogAPIRequest(ip: string, userAgent: string, method: string, route: string, userId?: string, status?: number) {
  if (method === 'GET' && status === 200 && !userId) {
    return
  }
  const timestamp = new Date()
  const event = {
    type: 'API_REQUEST',
    timestamp,
    severity: 'MEDIUM' as const,
    ip,
    userAgent,
    userId,
    details: {
      method,
      route,
      status,
    }
  }
  executeLogSecurityEvent(event)
}


export {
  executeLogSecurityEvent as logSecurityEvent,
  executeLogPageVisit as logPageVisit,
  executeLogFormSubmission as logFormSubmission,
  executeLogAPIRequest as logAPIRequest,
  executeLogLoginAttempt as logLoginAttempt
}