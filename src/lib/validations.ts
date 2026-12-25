import { z } from 'zod'
import { securityConfig } from './security.config'
import { THEME_IDS } from './themes'

const v = securityConfig.validation

const httpUrlSchema = z
  .string()
  .max(v.urlMaxLength)
  .refine(
    (val) => {
      if (val === '') return true
      try {
        const parsed = new URL(val)
        return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      } catch {
        return false
      }
    },
    { message: 'Must be a valid http(s) URL' }
  )

const optionalUrl = httpUrlSchema.nullable().optional()
const optionalDate = z
  .string()
  .refine((val) => val === '' || !Number.isNaN(Date.parse(val)), {
    message: 'Must be a valid date',
  })
  .nullable()
  .optional()

export const serviceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(v.titleMaxLength),
  slug: z.string().min(1, 'Slug is required').max(v.titleMaxLength).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().min(1, 'Description is required').max(v.descriptionMaxLength),
  content: z.string().max(v.contentMaxLength).nullable().optional(),
  icon: z.string().max(50).nullable().optional(),
  features: z.array(z.string().max(v.descriptionMaxLength)).max(v.maxFeatures).optional(),
  order: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
})

export const serviceUpdateSchema = serviceSchema.partial()

export const projectSchema = z.object({
  title: z.string().min(1, 'Title is required').max(v.titleMaxLength),
  slug: z.string().min(1, 'Slug is required').max(v.titleMaxLength).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().min(1, 'Description is required').max(v.descriptionMaxLength),
  content: z.string().max(v.postContentMaxLength).nullable().optional(),
  image: optionalUrl,
  technologies: z.array(z.string().max(100)).max(v.maxTechnologies).optional(),
  url: optionalUrl,
  github: optionalUrl,
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  startDate: optionalDate,
  endDate: optionalDate,
  serviceId: z.string().max(100).nullable().optional(),
})

export const projectUpdateSchema = projectSchema.partial()

export const postSchema = z.object({
  title: z.string().min(1, 'Title is required').max(v.titleMaxLength),
  slug: z.string().min(1, 'Slug is required').max(v.titleMaxLength).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  excerpt: z.string().max(v.descriptionMaxLength).nullable().optional(),
  content: z.string().min(1, 'Content is required').max(v.postContentMaxLength),
  coverImage: optionalUrl,
  tags: z.array(z.string().max(v.tagMaxLength)).max(v.maxTags).optional(),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  publishedAt: optionalDate,
})

export const postUpdateSchema = postSchema.partial()

export const testimonialSchema = z.object({
  name: z.string().min(1, 'Name is required').max(v.nameMaxLength),
  role: z.string().max(v.nameMaxLength).nullable().optional(),
  company: z.string().max(v.nameMaxLength).nullable().optional(),
  content: z.string().min(1, 'Content is required').max(2000),
  avatar: optionalUrl,
  rating: z.number().int().min(1).max(5).optional(),
  featured: z.boolean().optional(),
  approved: z.boolean().optional(),
})

export const testimonialUpdateSchema = testimonialSchema.partial()

export const teamMemberSchema = z.object({
  name: z.string().min(1, 'Name is required').max(v.nameMaxLength),
  role: z.string().min(1, 'Role is required').max(v.nameMaxLength),
  bio: z.string().max(v.contentMaxLength).nullable().optional(),
  image: optionalUrl,
  email: z.string().email('Must be a valid email').max(v.emailMaxLength).or(z.literal('')).nullable().optional(),
  linkedin: optionalUrl,
  github: optionalUrl,
  twitter: optionalUrl,
  order: z.number().int().min(0).optional(),
  published: z.boolean().optional(),
})

export const teamMemberUpdateSchema = teamMemberSchema.partial()

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(v.passwordMinLength, `Password must be at least ${v.passwordMinLength} characters`),
  newPassword: z.string().min(v.passwordMinLength, `Password must be at least ${v.passwordMinLength} characters`).max(v.passwordMaxLength),
})

export const updateUserSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(v.nameMaxLength),
})

export const contactSubmissionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(v.nameMaxLength),
  email: z.string().email('Must be a valid email').max(v.emailMaxLength),
  company: z.string().max(v.nameMaxLength).optional(),
  subject: z.string().max(v.titleMaxLength).optional(),
  message: z.string().min(1, 'Message is required').max(v.contentMaxLength),
  _hp: z.string().optional(),
  _ts: z.string().optional(),
  _elapsedMs: z.number().int().min(0).optional(),
})

export const contactStatusSchema = z.object({
  status: z.enum(['new', 'read', 'replied', 'archived']),
})

export const siteSettingsSchema = z.object({
  siteName: z.string().trim().min(1, 'Site name is required').max(v.nameMaxLength),
  siteTagline: z.string().max(v.titleMaxLength).nullable().optional(),
  siteDescription: z.string().max(v.descriptionMaxLength).nullable().optional(),
  email: z.string().email('Must be a valid email').max(v.emailMaxLength).or(z.literal('')).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  address: z.string().max(v.titleMaxLength).nullable().optional(),
  socialLinks: z
    .object({
      linkedin: optionalUrl,
      github: optionalUrl,
      twitter: optionalUrl,
    })
    .nullable()
    .optional(),
  theme: z.enum(THEME_IDS).optional(),
})

export type ValidationResult<T> = 
  | { success: true; data: T }
  | { success: false; errors: string[] }

export function validate<T>(schema: z.ZodType<T>, data: unknown): ValidationResult<T> {
  const result = schema.safeParse(data)
  
  if (result.success) {
    return { success: true, data: result.data }
  }
  
  const errors = result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`)
  return { success: false, errors }
}
