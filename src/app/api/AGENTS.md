# API Routes

**Purpose:** REST API endpoints for CMS operations authenticated via Better Auth.

## STRUCTURE

```
src/app/api/
├── auth/
│   └── [...all]/route.ts   # Better Auth catch-all (sign-in, sign-out, 2FA, passkeys, password change)
├── blog/
│   ├── [id]/route.ts
│   └── route.ts
├── contact/
│   ├── [id]/route.ts       # GET/PATCH/DELETE (ADMIN only)
│   └── route.ts            # GET (ADMIN only), POST (public, 5/min/IP)
├── health/
│   └── route.ts            # Returns { status: 'healthy' | 'unhealthy' }
├── projects/
│   ├── [id]/route.ts
│   └── route.ts
├── services/
│   ├── [id]/route.ts
│   └── route.ts
├── settings/
│   └── route.ts            # GET (public), PUT (ADMIN only)
├── team/
│   ├── [id]/route.ts
│   └── route.ts
├── test/
│   └── clear-rate-limit/route.ts   # Dev only (404 in prod)
├── testimonials/
│   ├── [id]/route.ts
│   └── route.ts
└── user/
    └── route.ts
```

## WHERE TO LOOK

| Endpoint | Purpose |
|----------|---------|
| `POST /api/services` | Create service (`ADMIN`/`EDITOR`) |
| `PUT /api/services/[id]` | Update service (`ADMIN`/`EDITOR`) |
| `DELETE /api/services/[id]` | Delete service (`ADMIN`/`EDITOR`) |
| `GET /api/services?all=true` | All services (`ADMIN`/`EDITOR`) |
| `GET /api/settings` | Public site settings |
| `PUT /api/settings` | Update site settings (`ADMIN` only) |
| `POST /api/contact` | Public contact submission (5/min/IP) |
| `GET/PATCH/DELETE /api/contact/[id]` | Manage submissions (`ADMIN` only) |
| `POST /api/auth/sign-in/email` | Email/password sign-in (Better Auth) |
| `POST /api/auth/sign-out` | Sign out (Better Auth) |
| `POST /api/auth/change-password` | Change password (Better Auth) |
| `POST /api/auth/two-factor/*` | TOTP setup/verify/disable & backup codes (Better Auth) |
| `GET/POST /api/auth/passkey/*` | Passkey/WebAuthn options (`GET`), verify/update/delete (`POST`) |

## CONVENTIONS

- `GET ?all=true` requires `ADMIN`/`EDITOR` role, otherwise returns published/approved items only
- `GET /api/{blog,projects,services,team,testimonials}/[id]` returns `404` for unpublished/unapproved items unless authenticated as `ADMIN`/`EDITOR`
- `POST` creates, `PUT` with `[id]` updates (partial-safe via Zod `.partial()`), `DELETE` removes
- CMS mutation routes call `getRequestSession(request)` + `requireRole(...)` — **exceptions:** public `POST /api/contact`, Better Auth `/api/auth/*`, and dev-only `POST /api/test/clear-rate-limit`
- Rate limiting: Better Auth DB-backed limiter for `/api/auth/*` (60/min default, 10–20/min custom); `rateLimit('api')` (100/min) for CMS routes; `rateLimit('contact')` (5/min) for `POST /api/contact`

## ANTI-PATTERNS

- Never bypass authentication on protected mutation routes
- Don't return sensitive data in GET responses
- Avoid custom HTTP methods; use standard REST
- Never log secrets or tokens
