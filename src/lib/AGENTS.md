# Security & Utilities Library

**Purpose:** Centralized authentication, data access, validation, logging, and utility modules.

## Modules

| File | Purpose | Key Exports |
|------|---------|-------------|
| `auth.ts` | Better Auth 1.7 server config (`twoFactor`, `@better-auth/passkey`, DB rate limit) | `auth`, `requireRole`, `AuthSession`, `UserRole` |
| `auth-client.ts` | Better Auth React client (`twoFactorClient`, `passkeyClient`) | `authClient` |
| `auth-session.ts` | Server/Request session helpers | `getServerSession()`, `getRequestSession()` |
| `prisma.ts` | Prisma 7 client singleton (`@prisma/adapter-pg`) | `prisma` |
| `site-settings.ts` | Request-cached SiteSettings reader (with safe defaults) | `getSiteSettings()`, `PublicSiteSettings` |
| `content.ts` | Request-cached (`React.cache`) public content readers | `getPublishedServices()`, `getServiceBySlug()`, `getProjectBySlug()`, `getPostBySlug()` |
| `themes.ts` | Site-wide dark theme presets (`midnight`, `ocean`, `emerald`, `ember`, `ultraviolet`) | `THEMES`, `THEME_IDS`, `DEFAULT_THEME`, `resolveTheme()` |
| `security-logger.ts` | Security event logging (`SECURITY_LOG_DIR`) | `logLoginAttempt`, `logAPIRequest`, `logFormSubmission` |
| `validations.ts` | Zod input & partial-update schemas | `validate()`, `serviceSchema`, `projectSchema`, `siteSettingsSchema`, etc. |
| `rateLimit.ts` | Rate limiting middleware for CMS API routes | `rateLimit(type)` |
| `request.ts` | Proxy-aware client IP/UA helpers (prefers `X-Real-IP`) | `getClientIp()`, `getUserAgent()` |
| `sanitize.ts` | Markdown rendering (`marked`) + XSS prevention (`isomorphic-dompurify` v4) | `renderMarkdown()`, `sanitizeHtml()`, `sanitizePlainText()` |
| `security.config.ts` | Centralized security values | `securityConfig` |
| `utils.ts` | General utilities | `cn()`, etc. |

## Integration

```
Request → proxy.ts → rateLimit.ts → getRequestSession() / requireRole() → validations.ts → route.ts
                                                                       ↓
                                                              security-logger.ts
```

## Conventions

- **Always** use `validate(schema, body)` for API inputs
- **Always** use `sanitizeHtml()` for user-rendered HTML
- **Never** bypass rate limiting or auth checks on mutation routes
- **Never** log secrets, passwords, or tokens

## Security Config

Edit `security.config.ts` to adjust:
- CMS rate limits: API 100/min (`rateLimit('api')`), Contact form 5/min (`rateLimit('contact')`)
- Validation length limits

HSTS (`max-age=31536000; includeSubDomains; preload`) is configured at the reverse proxy (OPNsense HAProxy), not in `security.config.ts`. Auth rate limits (`/api/auth/*`) are configured in `src/lib/auth.ts` (DB-backed: 60/min default, 10/min on sign-in/2FA/password change, 20/min on passkeys).
