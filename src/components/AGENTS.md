# Components

**Purpose:** Organized component hierarchy for UI elements, sections, layout, and admin CMS managers.

## STRUCTURE

```
components/
├── admin/
│   ├── AdminSidebar.tsx
│   ├── BlogManager.tsx
│   ├── ContactsManager.tsx
│   ├── ProjectsManager.tsx
│   ├── ServicesManager.tsx
│   ├── SettingsManager.tsx
│   ├── TeamManager.tsx
│   └── TestimonialsManager.tsx
├── layout/
│   ├── Header.tsx
│   └── Footer.tsx              # Async Server Component (reads SiteSettings + Services)
├── sections/
│   ├── Contact.tsx             # Client form (receives email/location props from DB)
│   ├── Hero.tsx
│   ├── Projects.tsx            # Async Server Component (reads PostgreSQL)
│   ├── Services.tsx            # Async Server Component (reads PostgreSQL)
│   └── Testimonials.tsx        # Async Server Component (reads PostgreSQL)
└── ui/
    ├── BrandIcons.tsx          # LinkedIn & GitHub SVG icons
    ├── Button.tsx
    ├── Card.tsx
    └── Input.tsx
```

## CONVENTIONS

- Server Components by default; `'use client'` only for interactive stateful components
- Use Tailwind classes for all styling (e.g., `text-neon-blue`, `bg-dark-800`)
- Import animations from `motion/react`
- Import via `@/components/...` path alias
