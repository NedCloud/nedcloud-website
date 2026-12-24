import { test, expect, Page } from '@playwright/test'
import { OTP } from 'otplib'
import { execSync } from 'child_process'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@nedcloudsolutions.nl'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'changeme-immediately-123!'
const BASE_URL = process.env.BETTER_AUTH_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000'

test.describe.configure({ mode: 'serial' })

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

function extractSecretFromTotpUri(totpURI: string): string {
  const secret = new URL(totpURI).searchParams.get('secret')
  if (!secret) {
    throw new Error(`Missing secret in totpURI: ${totpURI}`)
  }
  return secret
}

test.describe('Better Auth TOTP 2FA', () => {
  test.beforeEach(async () => {
    try {
      await fetch(`${BASE_URL}/api/test/clear-rate-limit`, { method: 'POST' })
    } catch {
      // Endpoint unavailable in production
    }
  })

  async function loginWithPassword(page: Page): Promise<void> {
    await page.goto(`${BASE_URL}/admin/login`)
    await page.waitForSelector('input[name="email"]')
    await page.fill('input[name="email"]', ADMIN_EMAIL)
    await page.fill('input[name="password"]', ADMIN_PASSWORD)
    await page.click('button[type="submit"]')
  }

  async function enableTotpViaApi(
    page: Page
  ): Promise<{ secret: string; backupCodes: string[] }> {
    const enableRes = await page.request.post(`${BASE_URL}/api/auth/two-factor/enable`, {
      data: { password: ADMIN_PASSWORD },
    })
    if (!enableRes.ok()) {
      throw new Error(`Failed to enable 2FA: ${enableRes.status()} ${await enableRes.text()}`)
    }

    const enableData = (await enableRes.json()) as {
      totpURI: string
      backupCodes: string[]
    }

    const secret = extractSecretFromTotpUri(enableData.totpURI)
    const otp = new OTP()
    const code = otp.generateSync({ secret })

    const verifyRes = await page.request.post(`${BASE_URL}/api/auth/two-factor/verify-totp`, {
      data: { code },
    })
    if (!verifyRes.ok()) {
      throw new Error(`Failed to verify TOTP setup: ${verifyRes.status()} ${await verifyRes.text()}`)
    }

    expect(enableData.backupCodes.length).toBeGreaterThan(0)
    return { secret, backupCodes: enableData.backupCodes }
  }

  async function logout(page: Page): Promise<void> {
    const signOutButton = page.getByRole('button', { name: 'Sign out' })
    if (await signOutButton.isVisible().catch(() => false)) {
      await signOutButton.click()
      await page.waitForURL(/.*\/admin\/login/)
    } else {
      await page.context().clearCookies()
    }
  }

  async function setupAndEnable2FA(
    page: Page
  ): Promise<{ secret: string; backupCodes: string[] }> {
    runHelper('setup-user')
    await loginWithPassword(page)
    await page.waitForURL(/.*\/admin$/)
    return enableTotpViaApi(page)
  }

  test('complete TOTP flow - enable, logout, login with TOTP, verify enabled, disable', async ({
    page,
  }) => {
    const { secret } = await setupAndEnable2FA(page)

    await logout(page)

    await loginWithPassword(page)
    await page.waitForURL(/.*\/admin\/verify-2fa$/)

    await expect(page.locator('h1')).toContainText('Two-Factor Authentication')
    await expect(
      page.locator('text=Enter the 6-digit code from your authenticator app')
    ).toBeVisible()

    const otp = new OTP()
    const code = otp.generateSync({ secret })
    await page.fill('input[placeholder="000000"]', code)
    await page.click('button:has-text("Verify")')

    await page.waitForURL(/.*\/admin$/)
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

    await page.goto(`${BASE_URL}/admin/settings`)
    await expect(page.locator('text=2FA is enabled on your account')).toBeVisible()

    const disableRes = await page.request.post(`${BASE_URL}/api/auth/two-factor/disable`, {
      data: { password: ADMIN_PASSWORD },
    })
    expect(disableRes.ok()).toBe(true)
  })

  test('backup code login works via toggle', async ({ page }) => {
    const { backupCodes } = await setupAndEnable2FA(page)

    await logout(page)

    await loginWithPassword(page)
    await page.waitForURL(/.*\/admin\/verify-2fa$/)

    await page.getByRole('button', { name: 'Use a backup code' }).click()
    await expect(page.locator('input[placeholder="Backup code"]')).toBeVisible()

    await page.fill('input[placeholder="Backup code"]', backupCodes[0])
    await page.click('button:has-text("Verify")')

    await page.waitForURL(/.*\/admin$/)
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  })

  test('TOTP login rejects invalid code', async ({ page }) => {
    await setupAndEnable2FA(page)
    await logout(page)

    await loginWithPassword(page)
    await page.waitForURL(/.*\/admin\/verify-2fa$/)

    await page.fill('input[placeholder="000000"]', '000000')
    await page.click('button:has-text("Verify")')

    await expect(page.locator('.text-red-400')).toBeVisible({ timeout: 5000 })
    await expect(page).toHaveURL(/.*\/admin\/verify-2fa$/)
  })

  test('TOTP code input strips non-digits and limits to 6 digits', async ({ page }) => {
    await setupAndEnable2FA(page)
    await logout(page)

    await loginWithPassword(page)
    await page.waitForURL(/.*\/admin\/verify-2fa$/)

    const input = page.locator('input[placeholder="000000"]')
    await input.fill('12345')
    await expect(input).toHaveValue('12345')

    await input.fill('abc123')
    await expect(input).toHaveValue('123')
  })
})
