# App Router Structure

**Purpose:** Next.js 16 App Router pages, Server Component layouts, sitemap, and API endpoints.

## STRUCTURE

```
src/app/
├── about/page.tsx               # Bio + live Team members from DB
├── admin/
│   ├── login/
│   │   ├── layout.tsx           # Server redirect for authenticated sessions
│   │   └── page.tsx             # Password + Passkey sign-in
│   ├── verify-2fa/
│   │   ├── layout.tsx           # Server redirect for authenticated sessions
│   │   └── page.tsx             # TOTP + backup code verification
│   └── (dashboard)/
│       ├── layout.tsx           # Authoritative getServerSession() guard
│       ├── page.tsx             # Dashboard overview
│       ├── blog/page.tsx
│       ├── contacts/page.tsx
│       ├── projects/page.tsx
│       ├── services/page.tsx
│       ├── settings/page.tsx    # Profile, password, 2FA, passkeys, SiteSettings
│       ├── team/page.tsx
│       └── testimonials/page.tsx
├── api/
│   ├── auth/[...all]/route.ts   # Better Auth catch-all handler
│   ├── blog/[id?]/route.ts
│   ├── contact/[id?]/route.ts
│   ├── health/route.ts
│   ├── projects/[id?]/route.ts
│   ├── services/[id?]/route.ts
│   ├── settings/route.ts        # GET public, PUT ADMIN-only SiteSettings
│   ├── team/[id?]/route.ts
│   ├── test/clear-rate-limit/route.ts  # Dev-only
│   ├── testimonials/[id?]/route.ts
│   └── user/route.ts
├── blog/
│   ├── page.tsx                 # Live published posts listing
│   └── [slug]/page.tsx          # Dynamic post detail (sanitized HTML)
├── contact/page.tsx
├── privacy/page.tsx
├── projects/
│   ├── page.tsx                 # Live published projects listing
│   └── [slug]/page.tsx          # Dynamic project detail
├── services/
│   ├── page.tsx
│   └── [slug]/page.tsx          # Dynamic service detail
├── terms/page.tsx
├── layout.tsx                   # Root layout with dynamic SiteSettings metadata
├── not-found.tsx
├── page.tsx                     # Homepage (SSR from PostgreSQL)
├── robots.ts                    # Dynamic robots.txt from BETTER_AUTH_URL
└── sitemap.ts                   # Dynamic XML sitemap from PostgreSQL
```

## CONVENTIONS

- Public DB-backed pages export `dynamic = 'force-dynamic'` so admin edits appear immediately and Docker builds don't query PostgreSQL at build time.
- Server Components by default; `'use client'` only for interactive components (forms, auth UI, admin CRUD managers).
- Route group `(dashboard)` protects admin routes without changing URLs.
- Use `getSiteSettings()` (React `cache()`-wrapped) for shared metadata, Footer, and Contact info.
