# API Reference

This document describes all API endpoints for the Nedcloud Solutions website.

## Authentication

All CMS mutation endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) require a Better Auth session **except**:
- `POST /api/contact` (public contact form submission)
- `/api/auth/*` (handled by Better Auth; public sign-up is disabled)
- `POST /api/test/clear-rate-limit` (dev only; returns `404` in production)

**Authenticated Request Example:**
```bash
curl -X POST https://nedcloudsolutions.nl/api/services \
  -H "Content-Type: application/json" \
  -H "Cookie: __Secure-better-auth.session_token=..." \
  -d '{"title":"New Service","slug":"new-service","description":"..."}'
```
*(In local HTTP development, the cookie name has no `__Secure-` prefix: `better-auth.session_token`.)*

## Rate Limiting

| Route Type | Limit | Window | Header |
| :--- | :--- | :--- | :--- |
| CMS API routes (`rateLimit.ts`) | 100 requests/IP | 60 seconds | `Retry-After` |
| Contact form `POST /api/contact` | 5 requests/IP | 60 seconds | `Retry-After` |
| Auth routes default (Better Auth DB-backed) | 60 requests/IP | 60 seconds | `X-Retry-After` |
| Auth `/sign-in/email`, `/two-factor/*`, `/change-password` | 10 requests/IP | 60 seconds | `X-Retry-After` |
| Auth `/passkey/*` | 20 requests/IP | 60 seconds | `X-Retry-After` |

Rate-limited requests return `429 Too Many Requests`.

---

## Authentication Endpoints (Better Auth)

### `/api/auth/[...all]`

Handled by Better Auth (`toNextJsHandler(auth)` in `src/app/api/auth/[...all]/route.ts`). Public sign-up is disabled (`disableSignUp: true`).

**Core Endpoints:**
- `POST /api/auth/sign-in/email` - Sign in with email and password (redirects to 2FA when enabled)
- `POST /api/auth/sign-out` - Sign out and revoke session
- `GET /api/auth/get-session` - Get current session
- `POST /api/auth/update-user` - Update profile name
- `POST /api/auth/change-password` - Change password (supports `revokeOtherSessions`)

**Two-Factor Endpoints (`twoFactor` plugin):**
- `POST /api/auth/two-factor/enable` - Start TOTP setup (requires `password`; returns `totpURI` + `backupCodes`)
- `POST /api/auth/two-factor/verify-totp` - Verify 6-digit TOTP code (setup or login)
- `POST /api/auth/two-factor/verify-backup-code` - Verify backup recovery code during login
- `POST /api/auth/two-factor/disable` - Disable 2FA (requires `password`)

**Passkey Endpoints (`@better-auth/passkey` plugin):**
- `GET /api/auth/passkey/list-user-passkeys` - List current user's passkeys
- `GET /api/auth/passkey/generate-register-options` / `POST /api/auth/passkey/verify-registration` - Register a passkey
- `GET /api/auth/passkey/generate-authenticate-options` / `POST /api/auth/passkey/verify-authentication` - Passwordless passkey sign-in
- `POST /api/auth/passkey/update-passkey` - Rename a passkey
- `POST /api/auth/passkey/delete-passkey` - Delete a passkey

---

## Services Endpoints

### GET /api/services

List all services.

**Query Parameters:**
- `all=true` - Return all items (requires authenticated `ADMIN`/`EDITOR` session)

**Response:**
```json
[
  {
    "id": "clk123...",
    "title": "Cisco Data Center & Storage Fabrics",
    "slug": "infrastructure",
    "description": "...",
    "content": "...",
    "icon": "server",
    "features": ["Feature 1", "Feature 2"],
    "order": 1,
    "published": true
  }
]
```

### POST /api/services

Create a new service.

**Authentication:** Required (ADMIN/EDITOR)

**Request:**
```json
{
  "title": "New Service",
  "slug": "new-service",
  "description": "Short description",
  "content": "Full content HTML",
  "icon": "icon-name",
  "features": ["Feature 1"],
  "order": 0,
  "published": false
}
```

### PUT /api/services/[id]

Update a service.

**Authentication:** Required (ADMIN/EDITOR)

### DELETE /api/services/[id]

Delete a service.

**Authentication:** Required (ADMIN/EDITOR)

---

## Projects Endpoints

### GET /api/projects

List all projects.

**Query Parameters:**
- `all=true` - Return all projects (requires authenticated `ADMIN`/`EDITOR` session)

### POST /api/projects

Create a new project.

**Authentication:** Required (ADMIN/EDITOR)

**Request:**
```json
{
  "title": "Project Name",
  "slug": "project-name",
  "description": "Short description",
  "content": "Full description",
  "image": "/images/project.jpg",
  "technologies": ["Next.js", "TypeScript"],
  "url": "https://example.com",
  "github": "https://github.com/...",
  "featured": true,
  "published": true,
  "startDate": "2026-01-01",
  "serviceId": "clk123..."
}
```

### PUT /api/projects/[id]

Update a project.

### DELETE /api/projects/[id]

Delete a project.

---

## Blog Endpoints

### GET /api/blog

List all blog posts.

**Query Parameters:**
- `all=true` - Return all posts (requires authenticated `ADMIN`/`EDITOR` session)

### POST /api/blog

Create a new blog post.

**Authentication:** Required (ADMIN/EDITOR)

**Request:**
```json
{
  "title": "Post Title",
  "slug": "post-title",
  "excerpt": "Short excerpt",
  "content": "Full content",
  "coverImage": "/images/cover.jpg",
  "tags": ["tag1", "tag2"],
  "featured": false,
  "published": true
}
```

### PUT /api/blog/[id]

Update a blog post.

### DELETE /api/blog/[id]

Delete a blog post.

---

## Testimonials Endpoints

### GET /api/testimonials

List testimonials.

**Query Parameters:**
- `all=true` - Return all testimonials (requires authenticated `ADMIN`/`EDITOR` session)
- Default: Returns only approved, featured testimonials

### POST /api/testimonials

Create a testimonial.

**Authentication:** Required (ADMIN/EDITOR)

**Request:**
```json
{
  "name": "Client Name",
  "role": "CEO",
  "company": "Company",
  "content": "Testimonial text...",
  "avatar": "/images/avatar.jpg",
  "rating": 5,
  "featured": true,
  "approved": true
}
```

### PUT /api/testimonials/[id]

Update a testimonial.

### DELETE /api/testimonials/[id]

Delete a testimonial.

---

## Team Endpoints

### GET /api/team

List team members.

**Query Parameters:**
- `all=true` - Return all members (requires authenticated `ADMIN`/`EDITOR` session)

### POST /api/team

Create a team member.

**Authentication:** Required (ADMIN/EDITOR)

**Request:**
```json
{
  "name": "Team Member",
  "role": "Developer",
  "bio": "Bio text...",
  "image": "/images/member.jpg",
  "email": "member@example.com",
  "linkedin": "https://linkedin.com/in/...",
  "github": "https://github.com/...",
  "twitter": "https://twitter.com/...",
  "order": 1,
  "published": true
}
```

### PUT /api/team/[id]

Update a team member.

### DELETE /api/team/[id]

Delete a team member.

---

## Health Check

### GET /api/health

Returns database connectivity status.

**Authentication:** None

**Response (healthy):**
```json
{
  "status": "healthy"
}
```

**Response (unhealthy):** Returns status `503` with `{ "status": "unhealthy" }` when the database is unreachable.

---

## Site Settings Endpoints

### GET /api/settings

Returns public site settings (`siteName`, `siteTagline`, `siteDescription`, `email`, `phone`, `address`, `socialLinks`, `theme`).

**Authentication:** None

### PUT /api/settings

Updates site settings (validated via `siteSettingsSchema`) and revalidates the root layout. `theme` accepts `midnight`, `ocean`, `emerald`, `ember`, or `ultraviolet` (optional; preserves existing theme when omitted).

**Authentication:** Required (`ADMIN` only)

**Request:**
```json
{
  "siteName": "Nedcloud Solutions",
  "siteTagline": "Agentic AI & Infrastructure Consulting",
  "siteDescription": "...",
  "email": "info@nedcloudsolutions.nl",
  "phone": null,
  "address": "Netherlands",
  "socialLinks": {
    "linkedin": "https://www.linkedin.com/in/...",
    "github": "https://github.com/...",
    "twitter": null
  },
  "theme": "ember"
}
```

---

## Contact Endpoints

### GET /api/contact

List contact submissions.

**Authentication:** Required (`ADMIN` only)

### POST /api/contact

Submit a contact form (public endpoint, rate-limited to `5/min/IP`, honeypot + 2s timing check).

**Request:**
```json
{
  "name": "Sender Name",
  "email": "sender@example.com",
  "company": "Company",
  "subject": "Inquiry",
  "message": "Message text..."
}
```

### GET /api/contact/[id]

Fetch a single contact submission (`ADMIN` only).

### PATCH /api/contact/[id]

Update contact submission status (`new`, `read`, `replied`, `archived`) (`ADMIN` only).

### DELETE /api/contact/[id]

Delete a contact submission (`ADMIN` only).

---

## User Endpoints

### PATCH /api/user

Update current user profile.

**Authentication:** Required

**Request:**
```json
{
  "name": "New Name"
}
```

*(Password changes are handled by Better Auth at `POST /api/auth/change-password`.)*

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error message"
}
```

**Common HTTP Status Codes:**

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (not authenticated) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limited) |
| 500 | Internal Server Error |

---

## Input Validation

All inputs are validated using Zod schemas defined in `src/lib/validations.ts`.

**Common Validation Rules:**
- Title: 1-200 characters
- Content: 1-100,000 characters
- Password: minimum 8 characters
- Email: valid email format
- Slug: lowercase, alphanumeric with hyphens
