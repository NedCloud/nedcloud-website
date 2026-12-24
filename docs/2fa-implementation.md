# Two-Factor Authentication (2FA) & Passkeys

Authentication, TOTP 2FA, backup codes, and passkeys/WebAuthn are handled by **Better Auth 1.7** via `/api/auth/[...all]` (`src/lib/auth.ts`).

## Architecture

| Component | Location | Purpose |
|-----------|----------|---------|
| Server Config | `src/lib/auth.ts` | Better Auth instance (`twoFactor`, `@better-auth/passkey`, DB rate limit) |
| Client Config | `src/lib/auth-client.ts` | `authClient` with `twoFactorClient` & `passkeyClient` |
| Session Helpers | `src/lib/auth-session.ts` | `getServerSession()` / `getRequestSession()` |
| API Handler | `src/app/api/auth/[...all]/route.ts` | `toNextJsHandler(auth)` |
| Login UI | `src/app/admin/login/page.tsx` | Email/password + **Sign in with Passkey** |
| 2FA Verification UI | `src/app/admin/verify-2fa/page.tsx` | 6-digit TOTP & backup code toggle |
| Settings UI | `src/components/admin/SettingsManager.tsx` | Enable/disable TOTP, view backup codes, manage passkeys |

## Database Tables

- `two_factors`: encrypted TOTP `secret`, encrypted `backupCodes`, `verified`, `failedVerificationCount`, `lockedUntil`
- `passkeys`: WebAuthn `credentialID`, `publicKey`, `counter`, `deviceType`, `backedUp`, `transports`, `aaguid`
- `users.twoFactorEnabled`: indicates whether the user must complete 2FA after password sign-in
- `rate_limits`: database-backed rate limiter store

## Endpoints (Better Auth)

- `POST /api/auth/two-factor/enable` — requires `password`; returns `totpURI` and `backupCodes`
- `POST /api/auth/two-factor/verify-totp` — verifies 6-digit TOTP code (setup or login)
- `POST /api/auth/two-factor/verify-backup-code` — verifies a single-use backup code
- `POST /api/auth/two-factor/disable` — requires `password`
- `GET /api/auth/passkey/list-user-passkeys` — lists registered passkeys
- `POST /api/auth/passkey/generate-register-options` & `verify-registration`
- `POST /api/auth/passkey/generate-authenticate-options` & `verify-authentication`
- `POST /api/auth/passkey/update-passkey` & `delete-passkey`

## Environment Variables

```env
BETTER_AUTH_SECRET="your-32-character-random-secret"
BETTER_AUTH_URL="https://www.nedcloudsolutions.nl"
WEBAUTHN_RP_ID="nedcloudsolutions.nl"
WEBAUTHN_RP_NAME="Nedcloud Solutions Admin"
WEBAUTHN_ORIGIN="https://www.nedcloudsolutions.nl"
```

## Recovery

### Reset password only
```bash
USER_EMAIL=admin@example.com USER_PASSWORD='new-strong-password' npx tsx scripts/set-user-password.ts
```

### Reset password and clear lost 2FA (TOTP + backup codes)
```bash
USER_EMAIL=admin@example.com USER_PASSWORD='new-strong-password' RESET_2FA=true npx tsx scripts/set-user-password.ts
```

This updates the credential hash, deletes `two_factors` rows and pending 2FA verification records, sets `twoFactorEnabled = false`, and revokes existing sessions. Re-enroll 2FA immediately after signing in.
