# WebAuthn E2E Tests

This directory contains Playwright E2E tests for WebAuthn functionality.

## Prerequisites

1. **Install Playwright browsers** (if not already done):
   ```bash
   npx playwright install chromium
   ```

2. **Ensure environment variables are set** in `.env.local`:
   - `ADMIN_EMAIL` - Admin user email
   - `ADMIN_PASSWORD` - Admin user password
   - `DATABASE_URL` - PostgreSQL connection string
   - `BETTER_AUTH_SECRET` - Better Auth encryption/signing secret
   - `BETTER_AUTH_URL` - Application base URL (e.g., `http://localhost:3000`)

3. **Database is running**:
   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

4. **Application is running** (or use auto-start):
   ```bash
   npm run dev
   ```

## Running Tests

### Run all E2E tests
```bash
npx playwright test e2e/
```

### Run specific test file
```bash
npx playwright test e2e/webauthn.spec.ts
```

### Run in headed mode (see browser)
```bash
npx playwright test e2e/webauthn.spec.ts --headed
```

### Run with debug mode
```bash
npx playwright test e2e/webauthn.spec.ts --debug
```

## Test Coverage

### `webauthn.spec.ts`

Tests the complete Better Auth passkey flow:

1. **Setup**: Resets admin user credentials via `scripts/e2e-db-helper.ts`
2. **Password Login**: Logs in with email + password on `/admin/login`
3. **Registration**: Registers a virtual passkey in `/admin/settings`
4. **Logout**: Signs out via sidebar
5. **Passkey Sign-In**: Signs in passwordlessly via **Sign in with Passkey** on `/admin/login`
6. **Assertions**: Verifies credential persistence, dashboard access, and unauthenticated redirect

### `2fa-totp-regression.spec.ts`

Tests the Better Auth TOTP & backup code flow via `/api/auth/two-factor/*` and `/admin/verify-2fa`.

### Virtual Authenticator

Uses Chrome DevTools Protocol (CDP) to simulate a hardware security key:
- Protocol: CTAP2
- Transport: USB
- Resident key support: Enabled
- User verification: Enabled
- Automatic presence simulation: Enabled

## Test Data

Tests automatically:
- Clean up WebAuthn/passkey credentials after each suite run (`afterAll` in `webauthn.spec.ts`)
- Reset auth state before each TOTP test (`setup-user` in `2fa-totp-regression.spec.ts`)
- Use the seeded admin credentials from `.env.local`

## Troubleshooting

### Test fails with "browser not found"
Install Playwright browsers:
```bash
npx playwright install
```

### Test fails with database connection
Ensure PostgreSQL is running:
```bash
docker compose -f docker-compose.dev.yml up -d
```

### Test fails with 404 errors
Ensure the Next.js dev server is running on port 3000, or the `webServer` config in `playwright.config.ts` will auto-start it.

### WebAuthn operations timeout
The virtual authenticator requires Chromium. Tests are configured to only run on Chromium.

## Configuration

See `playwright.config.ts` in the project root for:
- Base URL configuration
- Browser settings
- Screenshot/video capture settings
- Parallel execution settings
