# 2FA & Passkeys Cheat Sheet (Better Auth)

> **TL;DR:** All auth, TOTP 2FA, backup codes, and passkeys run through **Better Auth 1.7** at `/api/auth/[...all]`. Self-signup is disabled.

---

## Emergency Account Recovery

### Option 1 — Reset password only (keeps 2FA on)
```bash
USER_EMAIL=admin@example.com USER_PASSWORD='new-strong-password' npx tsx scripts/set-user-password.ts
```

### Option 2 — Reset password **and** wipe lost 2FA
```bash
USER_EMAIL=admin@example.com USER_PASSWORD='new-strong-password' RESET_2FA=true npx tsx scripts/set-user-password.ts
```

**What this does:**
1. Updates (or creates) the user's `credential` row in `accounts`.
2. Clears a stale `twoFactorEnabled` flag if no `two_factors` row exists.
3. With `RESET_2FA=true`: deletes `two_factors` rows + pending `2fa-*` verification records and sets `twoFactorEnabled = false`.
4. Revokes all active sessions for that user.

> **After recovery:** sign in right away and re-enroll TOTP 2FA and/or a passkey in `/admin/settings`.

---

## How Auth Is Wired

| Piece | File |
| :--- | :--- |
| Server config (`twoFactor`, `passkey`, DB rate limit) | `src/lib/auth.ts` |
| React client (`twoFactorClient`, `passkeyClient`) | `src/lib/auth-client.ts` |
| Session helpers (`getServerSession`, `getRequestSession`) | `src/lib/auth-session.ts` |
| API catch-all (`toNextJsHandler`) | `src/app/api/auth/[...all]/route.ts` |
| Login UI (password + **Sign in with Passkey**) | `src/app/admin/login/page.tsx` |
| 2FA prompt UI (TOTP + backup code toggle) | `src/app/admin/verify-2fa/page.tsx` |
| Manage TOTP & Passkeys UI | `src/components/admin/SettingsManager.tsx` |

---

## Database Tables Used

| Table | Stores |
| :--- | :--- |
| `users` | `email`, `name`, `role` (`ADMIN`/`EDITOR`), `twoFactorEnabled` |
| `sessions` | Active DB-backed sessions |
| `accounts` | `scrypt` password hash (`providerId = 'credential'`) |
| `verifications` | Short-lived challenges / pending 2FA records |
| `two_factors` | Encrypted TOTP secret, backup codes, failed-attempt lockout |
| `passkeys` | WebAuthn credential ID, public key, counter, device type |
| `rate_limits` | DB-backed auth rate-limit counters |

---

## Required Env Vars

```env
BETTER_AUTH_SECRET="generate-with-openssl-rand-base64-32"
BETTER_AUTH_URL="https://www.nedcloudsolutions.nl"
WEBAUTHN_RP_ID="nedcloudsolutions.nl"          # domain only (no scheme, no port)
WEBAUTHN_RP_NAME="Nedcloud Solutions Admin"
WEBAUTHN_ORIGIN="https://www.nedcloudsolutions.nl"
```

> **Local dev:** `http://localhost:3000` and `WEBAUTHN_RP_ID=localhost` work without HTTPS.

---

## Endpoints Reference

| Method & Path | Purpose |
| :--- | :--- |
| `POST /api/auth/two-factor/enable` | Start TOTP setup (needs `password`; returns `totpURI` + `backupCodes`) |
| `POST /api/auth/two-factor/verify-totp` | Confirm 6-digit code (setup or login) |
| `POST /api/auth/two-factor/verify-backup-code` | Use a single-use backup code at login |
| `POST /api/auth/two-factor/disable` | Turn off TOTP (needs `password`) |
| `GET /api/auth/passkey/list-user-passkeys` | List registered passkeys |
| `GET /api/auth/passkey/generate-register-options` | Start passkey registration |
| `POST /api/auth/passkey/verify-registration` | Finish passkey registration |
| `GET /api/auth/passkey/generate-authenticate-options` | Start passkey sign-in |
| `POST /api/auth/passkey/verify-authentication` | Finish passkey sign-in |
| `POST /api/auth/passkey/update-passkey` | Rename a passkey |
| `POST /api/auth/passkey/delete-passkey` | Remove a passkey |

---

## Quick Troubleshooting

| Problem | Check |
| :--- | :--- |
| Passkey prompt fails on production | Verify `WEBAUTHN_RP_ID` has **no** `https://` or port, and `WEBAUTHN_ORIGIN` matches the browser URL exactly |
| Session cookie disappears after login | Ensure reverse proxy sends `X-Forwarded-Proto: https` |
| `429 Too Many Requests` | Wait 60 seconds (Better Auth DB-backed rate limit: 10/min on login/2FA, 20/min on passkey) |
| Locked out after failed 2FA attempts | Wait for `lockedUntil` to expire, or run the `RESET_2FA=true` recovery command above |
