# Nedcloud Solutions Website

A full-stack marketing website and CMS for Nedcloud Solutions — Agentic AI & Infrastructure Consulting.

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16.5 (App Router, Turbopack) |
| Language | TypeScript 6 |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL 19 |
| ORM | Prisma 7 (PostgreSQL driver adapter) |
| Authentication | Better Auth 1.7 (`twoFactor`, `@better-auth/passkey`) |
| Animations | Motion 15 (`motion/react`) |
| Deployment | Docker (multi-stage build, Node.js 26) |

## Features

- Dark theme with cyan/blue neon accents
- Responsive design (mobile-first)
- CMS for content management (services, projects, blog, testimonials, team)
- Contact form with submission tracking
- Admin dashboard powered by Better Auth (email/password, TOTP 2FA, backup codes, passkeys/WebAuthn)
- Security: Better Auth DB-backed sessions & rate limiting, Zod validation, DOMPurify XSS prevention, security headers, security event logging

---

## Development Setup

### Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | 26+ | JavaScript runtime (Active LTS) |
| npm | 11+ | Package manager |
| Docker | 24+ | Container runtime (for PostgreSQL) |
| Docker Compose | 2+ | Multi-container orchestration |

### Setup

1. **Clone and install:**
   ```bash
   git clone https://github.com/NedCloud/nedcloud-website.git
   cd nedcloud-website
   npm install
   ```

2. **Create environment file:**
   ```bash
   cp .env.local.example .env.local
   ```

   Generate secrets:
   ```bash
   openssl rand -base64 32   # BETTER_AUTH_SECRET
   openssl rand -base64 16   # DB_PASSWORD, ADMIN_PASSWORD
   ```

3. **Start PostgreSQL:**
   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

4. **Initialize the database:**
   ```bash
   npm run prisma:migrate   # Migrations (recommended)
   # or
   npm run db:push          # Push schema directly (no migration files)
   ```

5. **Seed initial data:**
   ```bash
   npm run prisma:seed
   ```

6. **Start the development server:**
   ```bash
   npm run dev
   ```

   Open http://localhost:3000

---

## Access Points

| URL | Description |
|-----|-------------|
| http://localhost:3000 | Public website |
| http://localhost:3000/admin/login | Admin dashboard |
| http://localhost:3000/api | API endpoints |

---

## Available Scripts

```bash
npm run dev              # Start dev server
npm run build            # Production build (runs prisma generate first)
npm run start            # Start production server
npm run lint             # Run ESLint

npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run migrations
npm run prisma:studio    # Open Prisma Studio GUI
npm run prisma:seed      # Seed database (also rotates ADMIN_PASSWORD)
npm run db:push          # Push schema changes (no migrations)
npm run test:e2e         # Run Playwright E2E tests
```

---

## Project Structure

```
src/
├── app/                      # App Router (pages, layouts, API routes)
│   ├── admin/(dashboard)/    # Protected admin area
│   ├── admin/login/          # Login page (password + Passkey sign-in)
│   ├── admin/verify-2fa/     # TOTP & backup code verification page
│   ├── api/
│   │   ├── auth/[...all]/    # Better Auth catch-all handler
│   │   ├── blog/[id?]/       # Blog CRUD
│   │   ├── contact/[id?]/    # Contact submissions CRUD
│   │   ├── health/           # Health check
│   │   ├── projects/[id?]/   # Projects CRUD
│   │   ├── services/[id?]/   # Services CRUD
│   │   ├── team/[id?]/       # Team CRUD
│   │   ├── test/             # Dev-only helpers
│   │   ├── testimonials/[id?]/ # Testimonials CRUD
│   │   └── user/             # User profile update
│   └── services/[slug]/      # Service detail page
├── components/
│   ├── admin/                # CRUD managers for CMS
│   ├── layout/               # Header, Footer
│   ├── sections/             # Homepage sections (Hero, Services, Projects...)
│   └── ui/                   # Button, Card, Input, BrandIcons
├── lib/
│   ├── auth.ts               # Better Auth server config
│   ├── auth-client.ts        # Better Auth React client
│   ├── auth-session.ts       # Server/Request session helpers
│   ├── prisma.ts             # Prisma client singleton (driver adapter)
│   ├── sanitize.ts           # DOMPurify HTML sanitization
│   ├── security-logger.ts    # Security event logging
│   ├── rateLimit.ts          # Rate limiting for CMS API routes
│   ├── request.ts            # Proxy-aware client IP/UA helpers
│   ├── security.config.ts    # Central security configuration
│   ├── utils.ts              # Utility functions (cn, etc.)
│   └── validations.ts        # Zod input validation schemas
└── proxy.ts                  # Optimistic cookie check for /admin/*

prisma/
├── schema.prisma             # Database models (Better Auth + CMS)
├── seed.ts                   # Seed data + admin credential provisioning
└── migrations/               # Migration history

prisma.config.ts              # Prisma v7 configuration
next.config.ts                # Next.js configuration
Dockerfile                    # Multi-stage production build (Node 26)
docker-compose.yml            # Production deployment (PG 19 + app + migrate profile)
docker-compose.dev.yml        # Development database (PG 19)
```

---

## Environment Variables

See `.env.local.example` for full documentation.

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `DB_USER` | Yes | Database user (used by Docker Compose) |
| `DB_PASSWORD` | Yes | Database password (required by Compose) |
| `DB_NAME` | Yes | Database name |
| `DB_PORT` | No | Database port (default: 5432, dev only) |
| `APP_BIND_IP` | No | Host bind IP for app port (default: `127.0.0.1`) |
| `APP_PORT` | No | Host port for app (default: `3000`) |
| `BETTER_AUTH_SECRET` | Yes | Better Auth encryption/signing secret |
| `BETTER_AUTH_URL` | Yes | Application base URL (e.g. `https://www.nedcloudsolutions.nl`) |
| `WEBAUTHN_RP_ID` | Prod | Relying party domain (no scheme/port) |
| `WEBAUTHN_RP_NAME` | No | Passkey display name |
| `WEBAUTHN_ORIGIN` | Prod | Exact origin URL (e.g. `https://www.nedcloudsolutions.nl`) |
| `ADMIN_EMAIL` | Seeding | Admin email for initial seed |
| `ADMIN_PASSWORD` | Seeding | Admin password for initial seed / rotation |

---

## Security

### Authentication

- **Better Auth 1.7** with Prisma PostgreSQL adapter and database-backed sessions
- Public self-signup disabled (`disableSignUp: true`); accounts are provisioned via seed or `scripts/set-user-password.ts`
- Role-based access control (`ADMIN` / `EDITOR`) via `requireRole()`
- Passwords hashed with Better Auth's built-in `scrypt` (`better-auth/crypto`)
- Admin pages validated server-side via `getServerSession()` (plus optimistic cookie check in `src/proxy.ts` and server-side redirects in `/admin/login` and `/admin/verify-2fa` layouts)

### Two-Factor Authentication & Passkeys

Handled natively under `/api/auth/[...all]`:

- **TOTP 2FA (`twoFactor` plugin):** enable/disable require password confirmation, encrypted secrets at rest, single-use backup codes, DB-backed failed-attempt lockout
- **Passkeys (`@better-auth/passkey` plugin):** phishing-resistant WebAuthn registration and passwordless sign-in
- **Admin recovery:** `USER_EMAIL=... USER_PASSWORD=... [RESET_2FA=true] npx tsx scripts/set-user-password.ts`

### Rate Limiting

- **Auth routes (`/api/auth/*`):** Better Auth database-backed limiter (`rate_limits` table) — 10/min on sign-in, 2FA, and password change; 20/min on passkey endpoints
- **CMS API routes:** `src/lib/rateLimit.ts` (100 requests/60s per IP, reading `X-Real-IP` first)

### Other Security Measures

- **Input validation:** Zod schemas for CMS API routes (`src/lib/validations.ts`)
- **Draft protection:** `GET /api/{blog,projects,services,team,testimonials}/[id]` returns `404` for unpublished/unapproved items unless authenticated as `ADMIN`/`EDITOR`
- **XSS prevention:** DOMPurify (`isomorphic-dompurify` v4) sanitizes rendered HTML
- **Security headers:** CSP, HSTS, X-Frame-Options, X-Content-Type-Options (`next.config.ts`)
- **Security logging:** Events logged to `logs/security.log` (`SECURITY_LOG_DIR`)
- **Backup:** Automated database backups with 7-day retention (`scripts/backup.sh`)

---

## Database Schema

| Model | Description |
|-------|-------------|
| `User` | Users with role (`ADMIN`/`EDITOR`) and `twoFactorEnabled` |
| `Session` | Better Auth database sessions |
| `Account` | Better Auth accounts (stores credential password hash) |
| `Verification` | Better Auth verification/challenge records |
| `TwoFactor` | Encrypted TOTP secrets, backup codes, and lockout counters |
| `Passkey` | Registered WebAuthn/passkey credentials |
| `RateLimit` | Better Auth DB-backed rate limiter records |
| `Service` | Services offered |
| `Project` | Portfolio projects with technologies |
| `Post` | Blog posts with tags and author |
| `Testimonial` | Client testimonials with approval workflow |
| `TeamMember` | Team members with social links |
| `ContactSubmission` | Contact form submissions |
| `SiteSettings` | Site-wide configuration |
| `Page` | CMS pages with SEO metadata |

---

## Production Deployment (Docker Compose)

```bash
# 1. Create env file
cp .env.local.example .env.local && chmod 600 .env.local

# 2. Ensure logs directory is writable by container UID 1001
mkdir -p logs && sudo chown 1001:1001 logs

# 3. Start DB, run migrations, seed admin
docker compose --env-file .env.local up -d postgres
docker compose --env-file .env.local --profile migrate run --rm migrate
docker compose --env-file .env.local --profile migrate run --rm migrate npx prisma db seed

# 4. Build and start the app (binds to 127.0.0.1:3000 by default)
docker compose --env-file .env.local up -d --build app
curl http://127.0.0.1:3000/api/health
```

*(Note: upgrading an existing PostgreSQL 16 volume to PostgreSQL 19 requires a dump/restore — see `docs/backup-restore-procedure.md`.)*

### Production Checklist

- Set `BETTER_AUTH_URL` and `WEBAUTHN_ORIGIN` to the canonical HTTPS domain
- Set `WEBAUTHN_RP_ID` to the domain without scheme/port
- Generate strong `BETTER_AUTH_SECRET` and `DB_PASSWORD`
- Keep PostgreSQL unexposed (internal Docker network only)
- Configure reverse proxy (e.g. HAProxy/Caddy) to overwrite `X-Real-IP` and set `X-Forwarded-Proto: https`
- Set strong `ADMIN_PASSWORD` and enable TOTP 2FA and/or a passkey in `/admin/settings`
- Verify backup automation (`scripts/backup.sh`) and review `logs/security.log` periodically

---

## License

MIT License — See [LICENSE.md](LICENSE.md) for details.
