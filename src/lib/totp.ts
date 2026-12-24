import * as crypto from 'crypto'
import { OTP } from 'otplib'
import QRCode from 'qrcode'

const APP_NAME = 'Nedcloud Solutions'

const otp = new OTP()

export function generateTOTPSecret(): string {
  return otp.generateSecret()
}

export function verifyTOTP(token: string, secret: string): boolean {
  try {
    const result = otp.verifySync({ token, secret })
    return result.valid === true
  } catch {
    return false
  }
}

export async function generateQRCodeDataURL(
  secret: string,
  email: string
): Promise<string> {
  const otpauth = otp.generateURI({
    secret,
    issuer: APP_NAME,
    label: email
  })
  return QRCode.toDataURL(otpauth)
}

export function generateBackupCodes(count: number = 8): string[] {
  const codes: string[] = []
  for (let i = 0; i < count; i++) {
    const code = crypto.randomBytes(4).toString('hex').toUpperCase()
    codes.push(code)
  }
  return codes
}

export function hashBackupCodes(codes: string[]): string[] {
  return codes.map(code => crypto.createHash('sha256').update(code).digest('hex'))
}

export function verifyBackupCode(
  providedCode: string,
  hashedCodes: string[]
): { valid: boolean; remainingCodes: string[] } {
  const hashedProvided = crypto
    .createHash('sha256')
    .update(providedCode.trim().toUpperCase())
    .digest('hex')
  const providedBuf = Buffer.from(hashedProvided, 'utf8')

  let matchedIndex = -1
  for (let i = 0; i < hashedCodes.length; i++) {
    const candidateBuf = Buffer.from(hashedCodes[i], 'utf8')
    if (
      candidateBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, providedBuf) &&
      matchedIndex === -1
    ) {
      matchedIndex = i
    }
  }

  if (matchedIndex === -1) {
    return { valid: false, remainingCodes: hashedCodes }
  }

  const remainingCodes = [
    ...hashedCodes.slice(0, matchedIndex),
    ...hashedCodes.slice(matchedIndex + 1)
  ]

  return { valid: true, remainingCodes }
}

function deriveEncryptionKey(encryptionKey: string): Buffer {
  return crypto
    .createHash('sha256')
    .update(encryptionKey)
    .digest()
    .subarray(0, 32)
}

export function encryptSecret(secret: string, key?: string): string {
  const encryptionKey = key || process.env.NEXTAUTH_SECRET
  if (!encryptionKey) {
    throw new Error('NEXTAUTH_SECRET is required for TOTP secret encryption')
  }
  const iv = crypto.randomBytes(12)
  const derivedKey = deriveEncryptionKey(encryptionKey)

  const cipher = crypto.createCipheriv('aes-256-gcm', derivedKey, iv)
  let encrypted = cipher.update(secret, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag()

  return `gcm:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

export function decryptSecret(encryptedSecret: string, key?: string): string {
  const encryptionKey = key || process.env.NEXTAUTH_SECRET
  if (!encryptionKey) {
    throw new Error('NEXTAUTH_SECRET is required for TOTP secret decryption')
  }
  const derivedKey = deriveEncryptionKey(encryptionKey)

  if (encryptedSecret.startsWith('gcm:')) {
    const parts = encryptedSecret.split(':')
    if (parts.length !== 4) {
      throw new Error('Invalid encrypted secret format')
    }
    const [, ivHex, authTagHex, encrypted] = parts
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')

    const decipher = crypto.createDecipheriv('aes-256-gcm', derivedKey, iv)
    decipher.setAuthTag(authTag)
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }

  // Legacy AES-256-CBC fallback for previously stored secrets
  const [ivHex, encrypted] = encryptedSecret.split(':')

  if (!ivHex || !encrypted) {
    throw new Error('Invalid encrypted secret format')
  }

  const iv = Buffer.from(ivHex, 'hex')
  const decipher = crypto.createDecipheriv('aes-256-cbc', derivedKey, iv)
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')

  return decrypted
}