# Nedcloud Solutions Website

Marketing website + CMS for Nedcloud Solutions, built with Next.js 16, PostgreSQL 19, Prisma 7, and Better Auth 1.7.

## TL;DR — Start Locally in 5 Steps

> **Need:** Node.js 26+, Docker running.

```bash
cp .env.local.example .env.local          # 1. Create env file (then fill in secrets)
docker compose -f docker-compose.dev.yml --env-file .env.local up -d  # 2. Start Postgres 19
npm run prisma:generate && npm run prisma:deploy && npm run prisma:seed # 3. Setup DB + admin
npm run dev                               # 4. Start app
```

**Done when:**
- `http://localhost:3000` loads the homepage.
- `http://localhost:3000/api/health` returns `"status":"healthy"`.
- `http://localhost:3000/admin/login` lets you sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local`.

---

## Stack at a Glance

| Layer | Tech |
| :--- | :--- |
| Framework | Next.js 16.5 (App Router, Turbopack) |
| Language | TypeScript 6 |
| Styling | Tailwind CSS v4 (5 dark theme presets configurable in Admin → Settings; default `ember`) |
| Animations | Motion 15 (`motion/react`) |
| Database | PostgreSQL 19 + Prisma 7 (`@prisma/adapter-pg`) |
| Auth | Better Auth 1.7 (`twoFactor` + `@better-auth/passkey`) |
| Runtime | Node.js 26 (Active LTS), multi-stage Docker |

---

## Where Things Live

| If you want to... | Go to... |
| :--- | :--- |
| Edit public pages | `src/app/` (`page.tsx`, `about/`, `services/`, `projects/`, `blog/`, `contact/`) |
| Edit admin CRUD screens | `src/components/admin/*Manager.tsx` |
| Edit REST API routes | `src/app/api/[resource]/[id?]/route.ts` |
| Change auth / 2FA / passkeys / rate limits | `src/lib/auth.ts` + `src/lib/auth-client.ts` |
| Change database tables | `prisma/schema.prisma` |
| Change site name / email / socials (no code!) | `/admin/settings` → **Site Settings** |
| Read auth / recovery runbook | [docs/2fa-implementation.md](docs/2fa-implementation.md) |
| Read backup / PG upgrade runbook | [docs/backup-restore-procedure.md](docs/backup-restore-procedure.md) |
| Read API reference | [docs/api-reference.md](docs/api-reference.md) |

---

## Local Setup (Step by Step)

1. **Install packages:**
   ```bash
   npm install
   ```
2. **Create `.env.local`:**
   ```bash
   cp .env.local.example .env.local && chmod 600 .env.local
   ```
3. **Generate secrets and paste them into `.env.local`:**
   ```bash
   openssl rand -base64 32   # BETTER_AUTH_SECRET
   openssl rand -hex 18      # DB_PASSWORD (URL-safe)
   ```
   > **Check:** Put the **exact same `DB_PASSWORD`** inside `DATABASE_URL` (`postgresql://nedcloud:<DB_PASSWORD>@localhost:5432/nedcloud`). Host-side Prisma commands read `DATABASE_URL` directly. Also set a strong `ADMIN_PASSWORD`.

4. **Start PostgreSQL 19:**
   ```bash
   docker compose -f docker-compose.dev.yml --env-file .env.local up -d
   ```
5. **Apply migrations + seed starter data:**
   ```bash
   npm run prisma:generate
   npm run prisma:deploy
   npm run prisma:seed
   ```
   > **Safe by default:** `prisma:seed` won't wipe existing testimonials or overwrite an existing admin password unless you explicitly pass `SEED_RESET_CONTENT=true` or `SEED_ROTATE_PASSWORD=true`. For routine password/2FA recovery, use `scripts/set-user-password.ts`.

6. **Run the dev server:**
   ```bash
   npm run dev
   ```

---

## Everyday Commands

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start dev server (`localhost:3000`) |
| `npm run build` | Generate Prisma client + production Next.js build |
| `npm run lint` | Run ESLint 10 |
| `npm run typecheck` | Run TypeScript check (`tsc --noEmit`) |
| `npm run prisma:generate` | Regenerate Prisma client |
| `npm run prisma:migrate` | Create/apply migrations (**dev only**) |
| `npm run prisma:deploy` | Apply migrations (**prod / CI**) |
| `npm run prisma:seed` | Load starter data (non-destructive by default) |
| `npm run prisma:studio` | Open DB GUI in browser |
| `npm run test:e2e` | Run Playwright E2E tests |

---

## Production Deploy (Docker Compose)

> **Heads up:** Always include `--env-file .env.local`. Without it, Compose can't read `DB_PASSWORD` or `APP_BIND_IP`.

1. **Create `.env.local` on the server (`chmod 600`)** with production values:
   - `BETTER_AUTH_URL` and `WEBAUTHN_ORIGIN` → your canonical `https://` URL
   - `WEBAUTHN_RP_ID` → domain only (no `https://`, no port)
   - `APP_BIND_IP` → `127.0.0.1` if proxy is on the same host, or the VM's private IP if HAProxy is on a separate host
   - Strong random `BETTER_AUTH_SECRET`, `DB_PASSWORD`, and `ADMIN_PASSWORD`

2. **Create writable log folder (container runs as UID `1001`):**
   ```bash
   mkdir -p logs && sudo chown 1001:1001 logs && chmod 750 logs
   ```

3. **Start Postgres + run migrations:**
   ```bash
   docker compose --env-file .env.local up -d postgres
   docker compose --env-file .env.local --profile migrate run --rm migrate
   ```

4. **First deploy only — seed admin + starter content:**
   ```bash
   docker compose --env-file .env.local --profile migrate run --rm migrate npx prisma db seed
   ```

5. **Build and start the app:**
   ```bash
   docker compose --env-file .env.local up -d --build app
   ```

6. **Verify it's healthy:**
   ```bash
   curl http://127.0.0.1:3000/api/health
   ```
   *(Replace `127.0.0.1` with `APP_BIND_IP` if bound to a private IP.)*

7. **Right after first login:** open `/admin/settings` and enable **TOTP 2FA** and/or add a **Passkey**.

> **Updating CMS copy on an existing install?** Run the idempotent sync script after pulling (updates only `SiteSettings`, the owner `TeamMember`, and the 4 `Service` tiles — never touches users, auth, posts, projects, testimonials, or contacts):
> ```bash
> docker compose --env-file .env.local --profile migrate run --rm --build migrate npx tsx scripts/sync-cms-content.ts
> ```
> Locally on the host: `npx tsx scripts/sync-cms-content.ts`.

> **Upgrading from an old PostgreSQL 16 volume?** Stop and read [docs/backup-restore-procedure.md](docs/backup-restore-procedure.md) first — PG 19 uses `/var/lib/postgresql` instead of `/var/lib/postgresql/data`.

---

## Security Summary

| Area | How it works |
| :--- | :--- |
| Auth & sessions | Better Auth 1.7, DB-backed sessions, `scrypt` password hashing, self-signup disabled |
| 2FA & Passkeys | TOTP + single-use backup codes + DB lockout; WebAuthn passkeys via `@better-auth/passkey` |
| Roles | `ADMIN` (full access + contacts + site settings) and `EDITOR` (content CRUD only) |
| Rate limiting | Better Auth DB-backed (`rate_limits`) for `/api/auth/*` (10–60/min); `rateLimit.ts` for CMS (100/min) and contact form (5/min) |
| Input & XSS | Zod schemas (`validations.ts`) + DOMPurify v4 (`sanitize.ts`) |
| Draft privacy | `GET /api/*/[id]` returns `404` for unpublished/unapproved items unless signed in as `ADMIN`/`EDITOR` |
| Proxy headers | Reverse proxy must **overwrite** `X-Real-IP` / `X-Forwarded-For` and set `X-Forwarded-Proto: https` + `X-Forwarded-Host` |
| Firewall | Keep `5432` internal to Docker; allow only your reverse proxy to reach `APP_PORT` |
| Headers & logs | Strict per-request nonce CSP in `src/proxy.ts`; `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` in `next.config.ts`; HSTS at reverse proxy (HAProxy); events written to `logs/security.log` |

---

## Quick Troubleshooting

| Problem | Fix |
| :--- | :--- |
| `DB_PASSWORD must be set` | You forgot `--env-file .env.local` in your `docker compose` command |
| `DATABASE_URL` not found during `seed` | Use `npm run prisma:seed` (runs `prisma db seed` and loads `.env.local`) |
| `Cannot reach database at localhost:5432` | Run `docker compose -f docker-compose.dev.yml --env-file .env.local up -d` |
| `EACCES` writing `logs/security.log` | Run `sudo chown 1001:1001 logs` on the host |
| Locked out of admin / lost 2FA | See recovery command in [docs/2fa-implementation.md](docs/2fa-implementation.md) |
| Port `3000` already in use | `lsof -i :3000` then stop the old process |

---

## License

MIT — see [LICENSE.md](LICENSE.md).
