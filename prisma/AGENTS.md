# Prisma Database

**Purpose:** PostgreSQL 19 schema, migrations, and seeding via Prisma 7 (`@prisma/adapter-pg`).

## STRUCTURE

```
prisma/
├── content.ts       # Shared CMS seed & sync content definitions
├── schema.prisma    # Better Auth + CMS models (output: ../src/generated/prisma)
├── seed.ts          # Initial data + admin user provisioning/password rotation
└── migrations/      # SQL migration history
```

## WHERE TO LOOK

| Task | Command/File |
|------|--------------|
| Update schema | `prisma/schema.prisma` |
| Create dev migration | `npm run prisma:migrate` |
| Apply migrations (prod/CI) | `npm run prisma:deploy` |
| Generate client | `npm run prisma:generate` |
| Seed database | `npm run prisma:seed` (runs `prisma db seed` via `prisma.config.ts`) |
| View data | `npm run prisma:studio` |

## CONVENTIONS

- Better Auth models: `User`, `Session`, `Account`, `Verification`, `TwoFactor`, `Passkey`, `RateLimit`
- CMS models: `Service`, `Project`, `Post`, `Testimonial`, `TeamMember`, `ContactSubmission`, `SiteSettings`, `Page`
- User roles: `ADMIN`, `EDITOR`
- Service slugs: `infrastructure`, `troubleshooting`, `upgrades`, `cloud-ai`
- Prisma 7 uses `provider = "prisma-client"` and `@prisma/adapter-pg` (no legacy `binaryTargets`)

## ANTI-PATTERNS

- Never modify applied migrations; create a new migration instead
- Never run `prisma migrate dev` in production — always use `prisma migrate deploy`
- Never commit `.env.local` or database dumps
- `seed.ts` is non-destructive by default; pass `SEED_RESET_CONTENT=true` to reset testimonials or `SEED_ROTATE_PASSWORD=true` to overwrite an existing admin password (prefer `scripts/set-user-password.ts` for recovery)
