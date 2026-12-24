import 'dotenv/config'
import { hashPassword } from 'better-auth/crypto'
import { prisma } from '../src/lib/prisma'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD

type Command = 'setup-user' | 'cleanup-credentials' | 'count-credentials' | 'reset-auth'

interface SetupResult {
  success: true
  userId: string
}

interface CleanupResult {
  success: true
  deletedCount: number
}

interface CountResult {
  success: true
  count: number
  names: (string | null)[]
}

interface ResetResult {
  success: true
  passkeysDeleted: number
}

type Result = SetupResult | CleanupResult | CountResult | ResetResult

function getEnv(): { email: string; password: string } {
  if (!ADMIN_EMAIL) {
    throw new Error('ADMIN_EMAIL environment variable is not set')
  }
  if (!ADMIN_PASSWORD) {
    throw new Error('ADMIN_PASSWORD environment variable is not set')
  }

  return { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }
}

async function setupUser(): Promise<SetupResult> {
  const { email, password } = getEnv()

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      emailVerified: true,
      role: 'ADMIN',
      twoFactorEnabled: false,
    },
    create: {
      email,
      name: 'Admin User',
      emailVerified: true,
      role: 'ADMIN',
      twoFactorEnabled: false,
    },
  })

  const hashedPassword = await hashPassword(password)
  const existingAccount = await prisma.account.findFirst({
    where: { userId: user.id, providerId: 'credential' },
  })

  if (existingAccount) {
    await prisma.account.update({
      where: { id: existingAccount.id },
      data: { password: hashedPassword },
    })
  } else {
    await prisma.account.create({
      data: {
        accountId: user.id,
        providerId: 'credential',
        userId: user.id,
        password: hashedPassword,
      },
    })
  }

  await prisma.twoFactor.deleteMany({ where: { userId: user.id } })
  await prisma.session.deleteMany({ where: { userId: user.id } })
  await prisma.rateLimit.deleteMany({})

  return { success: true, userId: user.id }
}

async function cleanupCredentials(): Promise<CleanupResult> {
  const { email } = getEnv()

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })

  if (!user) {
    return { success: true, deletedCount: 0 }
  }

  const result = await prisma.passkey.deleteMany({
    where: { userId: user.id },
  })

  return { success: true, deletedCount: result.count }
}

async function countCredentials(): Promise<CountResult> {
  const { email } = getEnv()

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })

  if (!user) {
    return { success: true, count: 0, names: [] }
  }

  const passkeys = await prisma.passkey.findMany({
    where: { userId: user.id },
    select: { name: true },
  })

  return {
    success: true,
    count: passkeys.length,
    names: passkeys.map((pk) => pk.name ?? null),
  }
}

async function resetAuth(): Promise<ResetResult> {
  const { email } = getEnv()

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })

  if (!user) {
    return { success: true, passkeysDeleted: 0 }
  }

  await prisma.twoFactor.deleteMany({ where: { userId: user.id } })
  await prisma.session.deleteMany({ where: { userId: user.id } })
  await prisma.rateLimit.deleteMany({})
  await prisma.user.update({
    where: { id: user.id },
    data: { twoFactorEnabled: false },
  })

  const result = await prisma.passkey.deleteMany({
    where: { userId: user.id },
  })

  return { success: true, passkeysDeleted: result.count }
}

async function run(): Promise<void> {
  const command = process.argv[2] as Command | undefined

  if (!command) {
    throw new Error('No command provided')
  }

  let result: Result

  switch (command) {
    case 'setup-user':
      result = await setupUser()
      break
    case 'cleanup-credentials':
      result = await cleanupCredentials()
      break
    case 'count-credentials':
      result = await countCredentials()
      break
    case 'reset-auth':
      result = await resetAuth()
      break
    default:
      throw new Error(`Unknown command: ${command}`)
  }

  console.log(JSON.stringify(result))
}

run()
  .then(() => {
    void prisma.$disconnect()
  })
  .catch((error) => {
    console.error(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      })
    )
    void prisma.$disconnect().finally(() => process.exit(1))
  })
