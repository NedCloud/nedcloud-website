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
│   ├── [id]/route.ts
│   └── route.ts
├── health/
│   └── route.ts
├── projects/
│   ├── [id]/route.ts
│   └── route.ts
├── services/
│   ├── [id]/route.ts
│   └── route.ts
├── team/
│   ├── [id]/route.ts
│   └── route.ts
├── test/
│   └── clear-rate-limit/route.ts   # Development only
├── testimonials/
│   ├── [id]/route.ts
│   └── route.ts
└── user/
    └── route.ts
```

## WHERE TO LOOK

| Endpoint | Purpose |
|----------|---------|
| `POST /api/services` | Create service |
| `PUT /api/services/[id]` | Update service |
| `DELETE /api/services/[id]` | Delete service |
| `GET /api/services?all=true` | All services (admin) |
| `POST /api/auth/sign-in/email` | Email/password sign-in (Better Auth) |
| `POST /api/auth/sign-out` | Sign out (Better Auth) |
| `POST /api/auth/change-password` | Change password (Better Auth) |
| `POST /api/auth/two-factor/*` | TOTP setup/verify/disable & backup codes (Better Auth) |
| `* /api/auth/passkey/*` | Passkey/WebAuthn registration, auth, list, delete (Better Auth) |

## CONVENTIONS

- `GET ?all=true` returns all records (authenticated), otherwise filtered by published/approved
- `GET /api/{blog,projects,services,team,testimonials}/[id]` returns `404` for unpublished/unapproved items unless authenticated as `ADMIN`/`EDITOR`
- `POST` creates, `PUT` with `[id]` updates (partial-safe via Zod `.partial()`), `DELETE` removes
- All mutation routes validate via `getRequestSession(request)` + `requireRole(...)`
- Rate limiting: Better Auth DB-backed limiter for `/api/auth/*`; `rateLimit('api')` (100/min) on CMS endpoints

## ANTI-PATTERNS

- Never bypass authentication on mutation routes
- Don't return sensitive data in GET responses
- Avoid custom HTTP methods; use standard REST
- Never log secrets or tokens
