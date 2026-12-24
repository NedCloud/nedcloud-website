-- Migrate auth tables from NextAuth v5 + custom 2FA/WebAuthn to Better Auth.
--
-- IMPORTANT (breaking data migration):
-- Pre-migration passwords (old bcrypt hashes), TOTP secrets, backup codes, and
-- WebAuthn credentials are discarded by this migration.
--   - `users."twoFactorEnabled"` is reset to `false` so users are not permanently
--     locked out with no `two_factors` row.
--   - Re-provision the seeded admin via `npx prisma db seed` (requires ADMIN_EMAIL
--     and ADMIN_PASSWORD).
--   - Re-provision any other existing ADMIN/EDITOR account via:
--     USER_EMAIL=... USER_PASSWORD=... npx tsx scripts/set-user-password.ts
--   - Users must re-enroll TOTP 2FA and passkeys in /admin/settings after signing in.

-- Drop legacy auth tables
DROP TABLE IF EXISTS "webauthn_challenges";
DROP TABLE IF EXISTS "webauthn_credentials";
DROP TABLE IF EXISTS "verification_tokens";
DROP TABLE IF EXISTS "sessions";
DROP TABLE IF EXISTS "accounts";

-- Update users table for Better Auth and clear stale 2FA flag
UPDATE "users" SET "name" = "email" WHERE "name" IS NULL;
UPDATE "users" SET "twoFactorEnabled" = false WHERE "twoFactorEnabled" = true;
ALTER TABLE "users"
  ALTER COLUMN "name" SET NOT NULL,
  ADD COLUMN IF NOT EXISTS "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  DROP COLUMN IF EXISTS "password",
  DROP COLUMN IF EXISTS "twoFactorSecret",
  DROP COLUMN IF EXISTS "twoFactorBackupCodes",
  DROP COLUMN IF EXISTS "twoFactorVerifiedAt";

-- Create Better Auth sessions table
CREATE TABLE "sessions" (
  "id" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "token" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL,
  CONSTRAINT "sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- Create Better Auth accounts table
CREATE TABLE "accounts" (
  "id" TEXT NOT NULL,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMP(3),
  "refreshTokenExpiresAt" TIMESTAMP(3),
  "scope" TEXT,
  "password" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "accounts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "accounts_userId_idx" ON "accounts"("userId");

-- Create Better Auth verifications table
CREATE TABLE "verifications" (
  "id" TEXT NOT NULL,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");

-- Create Better Auth two_factors table
CREATE TABLE "two_factors" (
  "id" TEXT NOT NULL,
  "secret" TEXT NOT NULL,
  "backupCodes" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "verified" BOOLEAN NOT NULL DEFAULT true,
  "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
  "lockedUntil" TIMESTAMP(3),
  CONSTRAINT "two_factors_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "two_factors_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "two_factors_secret_idx" ON "two_factors"("secret");
CREATE INDEX "two_factors_userId_idx" ON "two_factors"("userId");

-- Create Better Auth passkeys table
CREATE TABLE "passkeys" (
  "id" TEXT NOT NULL,
  "name" TEXT,
  "publicKey" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "credentialID" TEXT NOT NULL,
  "counter" INTEGER NOT NULL,
  "deviceType" TEXT NOT NULL,
  "backedUp" BOOLEAN NOT NULL,
  "transports" TEXT,
  "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  "aaguid" TEXT,
  CONSTRAINT "passkeys_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "passkeys_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "passkeys_userId_idx" ON "passkeys"("userId");
CREATE INDEX "passkeys_credentialID_idx" ON "passkeys"("credentialID");

-- Create Better Auth rate_limits table
CREATE TABLE "rate_limits" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL,
  "lastRequest" BIGINT NOT NULL,
  CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "rate_limits_key_key" ON "rate_limits"("key");
