# NEDCLOUD WEBSITE KNOWLEDGE BASE

**Stack:** Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 6.0.3, Tailwind CSS v4.3.5, Prisma 7.10.1 (`@prisma/adapter-pg`), PostgreSQL 19, Better Auth 1.7.32 (`twoFactor`, `@better-auth/passkey`), Motion 15, Node.js 26

## OVERVIEW

Full-stack marketing website + CMS for Nedcloud Solutions (Agentic AI & Infrastructure consulting). Dark futuristic theme with neon accents. Features admin dashboard powered by Better Auth (TOTP 2FA, backup codes, passkeys), centralized security layer, and automated backups.

## STRUCTURE

```
src/
├── app/                      # App Router (pages, layouts, API routes)
│   ├── admin/(dashboard)/    # Protected admin area with route groups
│   ├── admin/login/          # Login page (password + passkey) + session redirect layout
│   ├── admin/verify-2fa/     # TOTP & backup code verification + session redirect layout
│   ├── api/
│   │   ├── auth/[...all]/    # Better Auth catch-all handler
│   │   ├── blog/[id?]/       # Blog CRUD
│   │   ├── contact/[id?]/    # Contact form submissions CRUD
│   │   ├── health/           # Health check endpoint
│   │   ├── projects/[id?]/   # Projects CRUD
│   │   ├── services/[id?]/   # Services CRUD
│   │   ├── settings/         # SiteSettings GET/PUT (ADMIN-only PUT)
│   │   ├── team/[id?]/       # Team members CRUD
│   │   ├── test/             # Dev-only clear-rate-limit endpoint
│   │   ├── testimonials/[id?]/ # Testimonials CRUD
│   │   └── user/             # User profile PATCH
│   ├── blog/[slug]/          # Dynamic blog post detail page
│   ├── projects/[slug]/      # Dynamic project detail page
│   ├── services/[slug]/      # Service detail page
│   ├── robots.ts             # Dynamic robots.txt from BETTER_AUTH_URL
│   └── sitemap.ts            # Dynamic XML sitemap from PostgreSQL
├── components/
│   ├── admin/                # CRUD managers for CMS (modal pattern)
│   ├── layout/               # Header, Footer
│   ├── sections/             # Homepage sections (Hero, Services, Projects...)
│   └── ui/                   # Reusable: Button, Input, Card
├── lib/
│   ├── auth.ts               # Better Auth server config + requireRole()
│   ├── auth-client.ts        # Better Auth React client (twoFactorClient, passkeyClient)
│   ├── auth-session.ts       # getServerSession() / getRequestSession()
│   ├── prisma.ts             # Prisma client singleton (driver adapter)
│   ├── site-settings.ts      # Request-cached SiteSettings reader (React cache())
│   ├── themes.ts             # Dark theme presets (midnight, ocean, emerald, ember, ultraviolet)
│   ├── sanitize.ts           # Markdown rendering (marked) + DOMPurify HTML sanitization
│   ├── security-logger.ts    # Security event logging (SECURITY_LOG_DIR)
│   ├── rateLimit.ts          # Rate limiting middleware for CMS API routes
│   ├── request.ts            # getClientIp() / getUserAgent()
│   ├── security.config.ts    # Central security configuration
│   ├── utils.ts              # Utility functions (cn, etc.)
│   └── validations.ts        # Zod input validation schemas
└── proxy.ts                  # Per-request strict CSP nonce + optimistic cookie check for /admin/*
prisma/
├── content.ts                # Shared CMS seed & sync content definitions
├── schema.prisma             # Better Auth + CMS models
├── seed.ts                   # Initial data + admin provisioning/password rotation
└── migrations/               # Database migration history
scripts/
├── backup.sh                 # Automated database backup (7-day retention)
├── restore.sh                # Database restoration script
├── set-user-password.ts      # Provision/reset user credentials (supports RESET_2FA=true)
├── sync-cms-content.ts       # Idempotent CMS copy sync for existing DBs
├── e2e-db-helper.ts          # Playwright E2E database helper
└── analyze-logs.ts           # Security log analysis utility
docs/
├── api-reference.md          # Complete API documentation
├── 2fa-implementation.md     # Better Auth 2FA & Passkeys guide
└── backup-restore-procedure.md # Database backup/restore & PG 16->19 upgrade guide
```

## WHERE TO LOOK

| Task | Location |
|------|----------|
| Add/edit page | `src/app/[page]/page.tsx` |
| Add admin CRUD | `src/components/admin/[Name]Manager.tsx` + `src/app/api/[resource]/route.ts` |
| Modify auth | `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/auth-session.ts` |
| Database schema | `prisma/schema.prisma` |
| API endpoint | `src/app/api/[resource]/[id?]/route.ts` |

## CONVENTIONS

- **Path alias**: `@/*` maps to `./src/*`
- **Server Components** by default; `'use client'` directive for interactive components
- **Route groups**: `(dashboard)` for admin layout without affecting URL
- **API patterns**:
  - `GET` with `?all=true` returns all records (authenticated), otherwise filtered
  - `GET /[id]` returns `404` for unpublished/unapproved items unless authenticated as `ADMIN`/`EDITOR`
  - `POST` creates, `PUT` with `[id]` updates (partial-safe via Zod `.partial()`), `DELETE` removes
- **Animations**: Import from `motion/react` (not `framer-motion`)

## ANTI-PATTERNS

- **`as any`**, **`@ts-ignore`**, **`@ts-expect-error`** - Never
- **Hardcoded credentials** - Use `.env.local` (gitignored)
- **Empty catch blocks** - Never
- **Comments** - Code should be self-documenting

## SECURITY

### Authentication & Authorization
- **Better Auth 1.7** with Prisma PostgreSQL adapter and database-backed sessions (`disableSignUp: true`)
- **Two-Factor Authentication (2FA)**: `twoFactor` plugin (TOTP, encrypted secrets, backup codes, DB lockout)
- **Passkeys (WebAuthn)**: `@better-auth/passkey` plugin (passwordless sign-in + hardware/platform keys)
- **Admin protection**: `src/proxy.ts` performs optimistic cookie redirect; `src/app/admin/(dashboard)/layout.tsx` enforces `getServerSession()`; `src/app/admin/login/layout.tsx` and `src/app/admin/verify-2fa/layout.tsx` redirect validated sessions to `/admin`
- **API authentication**: Protected mutation routes call `getRequestSession(request)` + `requireRole(session, ...)` (**exceptions:** public `POST /api/contact`, Better Auth `/api/auth/*`, dev-only `POST /api/test/clear-rate-limit`)
- **Account recovery**: `USER_EMAIL=... USER_PASSWORD=... [RESET_2FA=true] npx tsx scripts/set-user-password.ts`

### Rate Limiting
- **Auth routes (`/api/auth/*`)**: Better Auth DB-backed limiter (`rate_limits` table; 60/min default, 10/min sign-in/2FA/password, 20/min passkeys; returns `X-Retry-After`)
- **CMS API routes**: `src/lib/rateLimit.ts` (100 req/min/IP; `POST /api/contact` is 5 req/min/IP; reads `X-Real-IP` first; returns `Retry-After`)

### Environment Variables
- `.env.local` contains: `DATABASE_URL`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `WEBAUTHN_RP_ID`, `WEBAUTHN_RP_NAME`, `WEBAUTHN_ORIGIN`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `APP_BIND_IP`, `APP_PORT`, and optional `SECURITY_LOG_DIR`
- Never commit `.env.local` - already in `.gitignore`
- Generate secrets: `openssl rand -base64 32`

### Security Checklist for Production
1. [ ] Set strong `BETTER_AUTH_SECRET` and `DB_PASSWORD`
2. [ ] Set `BETTER_AUTH_URL`, `WEBAUTHN_RP_ID`, and `WEBAUTHN_ORIGIN` to production domain
3. [ ] Set strong `ADMIN_PASSWORD` and enable TOTP 2FA and/or a passkey
4. [ ] Configure reverse proxy (HAProxy/Caddy) to overwrite `X-Real-IP` and set `X-Forwarded-Proto: https`
5. [ ] Keep PostgreSQL unexposed and bind app to `127.0.0.1` (or private VLAN IP)
6. [ ] Verify backup automation is running and review `logs/security.log` periodically

## COMMANDS

```bash
npm run dev              # Development server (localhost:3000)
npm run build            # Production build (includes prisma generate)
npm run lint             # ESLint
npm run typecheck        # TypeScript check
npm run prisma:deploy    # Apply migrations (production/CI)
npm run test:e2e         # Playwright E2E tests
docker compose --env-file .env.local up -d postgres
docker compose --env-file .env.local --profile migrate run --rm migrate
docker compose --env-file .env.local --profile migrate run --rm migrate npx prisma db seed
docker compose --env-file .env.local --profile migrate run --rm --build migrate npx tsx scripts/sync-cms-content.ts
docker compose --env-file .env.local up -d --build app
```

## NOTES

- Prisma 7 uses `provider = "prisma-client"` with `output = "../src/generated/prisma"` and `@prisma/adapter-pg`
- PostgreSQL 19 official Docker image uses `/var/lib/postgresql` as its volume mount target (versioned `PGDATA` subdirectory)
- Service slugs: `infrastructure`, `troubleshooting`, `upgrades`, `cloud-ai`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
