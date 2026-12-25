-- DropIndex
DROP INDEX IF EXISTS "two_factors_userId_idx";

-- DropIndex
DROP INDEX IF EXISTS "passkeys_credentialID_idx";

-- CreateIndex
CREATE INDEX "sessions_expiresAt_idx" ON "sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "verifications_expiresAt_idx" ON "verifications"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "two_factors_userId_key" ON "two_factors"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "passkeys_credentialID_key" ON "passkeys"("credentialID");

-- CreateIndex
CREATE INDEX "rate_limits_lastRequest_idx" ON "rate_limits"("lastRequest");

-- CreateIndex
CREATE INDEX "services_published_order_idx" ON "services"("published", "order");

-- CreateIndex
CREATE INDEX "projects_published_featured_createdAt_idx" ON "projects"("published", "featured", "createdAt");

-- CreateIndex
CREATE INDEX "posts_published_featured_publishedAt_idx" ON "posts"("published", "featured", "publishedAt");

-- CreateIndex
CREATE INDEX "testimonials_approved_featured_createdAt_idx" ON "testimonials"("approved", "featured", "createdAt");

-- CreateIndex
CREATE INDEX "team_members_published_order_idx" ON "team_members"("published", "order");

-- CreateIndex
CREATE INDEX "contact_submissions_createdAt_idx" ON "contact_submissions"("createdAt");
