import { test, expect, Page, BrowserContext, CDPSession } from '@playwright/test'
import { execSync } from 'child_process'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@nedcloudsolutions.nl'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme-immediately-123!'
const BASE_URL = process.env.BETTER_AUTH_URL || process.env.BASE_URL || 'http://localhost:3000'

const PASSKEY_TIMEOUT = 30000
const LONG_TIMEOUT = 60000

interface VirtualAuthenticator {
  authenticatorId: string
}

interface CountResult {
  success: true
  count: number
  names: (string | null)[]
}

function runHelper(command: string): string {
  return execSync(`npx tsx scripts/e2e-db-helper.ts ${command}`, {
    encoding: 'utf8',
    env: {
      ...process.env,
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
    },
  })
}

function parseHelperOutput<T>(output: string): T {
  return JSON.parse(output.trim()) as T
}

test.describe('Better Auth Passkey Registration and Sign-In', () => {
  let context: BrowserContext
  let page: Page
  let cdpSession: CDPSession
  let virtualAuthenticator: VirtualAuthenticator | null = null

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext()
    runHelper('setup-user')
  })

  test.beforeEach(async () => {
    await context.clearCookies()

    try {
      await fetch(`${BASE_URL}/api/test/clear-rate-limit`, { method: 'POST' })
    } catch {
      // Endpoint unavailable in production
    }

    page = await context.newPage()
    cdpSession = await context.newCDPSession(page)
    await cdpSession.send('WebAuthn.enable')

    const response = await cdpSession.send('WebAuthn.addVirtualAuthenticator', {
      options: {
        protocol: 'ctap2',
        transport: 'usb',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    })

    virtualAuthenticator = {
      authenticatorId: response.authenticatorId,
    }
  })

  test.afterEach(async () => {
    if (virtualAuthenticator && cdpSession) {
      try {
        await cdpSession.send('WebAuthn.removeVirtualAuthenticator', {
          authenticatorId: virtualAuthenticator.authenticatorId,
        })
      } catch {
        // Ignore cleanup errors
      }
      virtualAuthenticator = null
    }

    await page.close()
  })

  test.afterAll(async () => {
    runHelper('cleanup-credentials')
    if (context) {
      await context.close()
    }
  })

  async function loginWithPassword(): Promise<void> {
    await page.goto(`${BASE_URL}/admin/login`)
    await page.waitForSelector('input[name="email"]', { timeout: PASSKEY_TIMEOUT })
    await page.fill('input[name="email"]', ADMIN_EMAIL)
    await page.fill('input[name="password"]', ADMIN_PASSWORD)
    await page.click('button[type="submit"]')
    await page.waitForURL(/.*\/admin$/, { timeout: PASSKEY_TIMEOUT })
  }

  async function logout(): Promise<void> {
    const signOutButton = page.getByRole('button', { name: 'Sign out' })
    await signOutButton.click()
    await page.waitForURL(/.*\/admin\/login$/, { timeout: PASSKEY_TIMEOUT })
  }

  async function registerPasskey(): Promise<void> {
    await page.goto(`${BASE_URL}/admin/settings`)
    await page.waitForSelector('button:has-text("Add Passkey")', { timeout: PASSKEY_TIMEOUT })

    await page.getByPlaceholder(/key name/i).fill('YubiKey 5C')
    await page.getByRole('button', { name: 'Add Passkey' }).click()

    let count = 0
    for (let attempt = 0; attempt < 10; attempt++) {
      await page.waitForTimeout(500)
      const result = parseHelperOutput<CountResult>(runHelper('count-credentials'))
      count = result.count
      if (count > 0) break
    }

    expect(count).toBeGreaterThan(0)
    await expect(page.getByText('YubiKey 5C').first()).toBeVisible({ timeout: PASSKEY_TIMEOUT })
  }

  test('completes full passkey registration and passwordless sign-in flow', async () => {
    test.setTimeout(LONG_TIMEOUT)

    await loginWithPassword()
    await registerPasskey()
    await logout()

    const passkeyButton = page.getByRole('button', { name: /Sign in with Passkey/i })
    await expect(passkeyButton).toBeVisible({ timeout: PASSKEY_TIMEOUT })
    await passkeyButton.click()

    await page.waitForURL(/.*\/admin$/, { timeout: PASSKEY_TIMEOUT })
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({
      timeout: PASSKEY_TIMEOUT,
    })
  })

  test('shows passkey sign-in option on login page', async () => {
    await page.goto(`${BASE_URL}/admin/login`)
    await expect(page.getByRole('button', { name: /Sign in with Passkey/i })).toBeVisible()
    await expect(page.locator('input[name="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
  })

  test('redirects unauthenticated visitors from /admin to /admin/login', async () => {
    await page.goto(`${BASE_URL}/admin`)
    await page.waitForURL(/.*\/admin\/login$/, { timeout: PASSKEY_TIMEOUT })
  })
})
