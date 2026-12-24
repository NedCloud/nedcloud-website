# Admin CRUD Managers

**Purpose:** CMS client components using a modal pattern for content and settings management.

## Managers

| Manager | Model | Key Fields / Actions |
|---------|-------|----------------------|
| `ServicesManager` | `Service` | title, slug, description, features[], order, published |
| `ProjectsManager` | `Project` | title, slug, description, technologies[], url, github, featured, published |
| `BlogManager` | `Post` | title, slug, excerpt, content, coverImage, tags[], featured, published |
| `TestimonialsManager` | `Testimonial` | name, role, company, content, avatar, rating, featured, approved |
| `TeamManager` | `TeamMember` | name, role, bio, image, email, linkedin, github, twitter, order, published |
| `ContactsManager` | `ContactSubmission` | name, email, company, subject, message, status (`PATCH`) |
| `SettingsManager` | `User` / `SiteSettings` / `TwoFactor` / `Passkey` | profile name, password change, TOTP 2FA, passkeys, and **Site Settings** (`ADMIN` only via `PUT /api/settings`) |

## API Patterns

- `POST` → create (`authorId` is set to `checkedSession.user.id` for posts & projects)
- `PUT` → partial-safe update (or `PATCH` for `/api/contact/[id]`)
- `DELETE` → remove
- `GET ?all=true` → all records (`ADMIN`/`EDITOR` only)

## SettingsManager (Better Auth)

Managed via `authClient` (`src/lib/auth-client.ts`) backed by `/api/auth/[...all]`:
- **Profile / Password:** `authClient.updateUser({ name })`, `authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true })`
- **TOTP 2FA:** `authClient.twoFactor.enable({ password })` → QR code via `qrcode` → `authClient.twoFactor.verifyTotp({ code })`; disable with `authClient.twoFactor.disable({ password })`
- **Passkeys:** `authClient.passkey.listUserPasskeys()`, `authClient.passkey.addPasskey({ name })`, `authClient.passkey.deletePasskey({ id })`
- **Site Settings:** `PUT /api/settings` (visible & editable for `ADMIN` only)
