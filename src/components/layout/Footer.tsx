import Link from 'next/link'
import { Mail } from 'lucide-react'
import { getPublishedServices } from '@/lib/content'
import { getSiteSettings } from '@/lib/site-settings'
import { DEFAULT_SITE_SETTINGS_CONTENT } from '../../../prisma/content'
import { LinkedinIcon, GithubIcon } from '@/components/ui/BrandIcons'

const companyLinks = [
  { href: '/about', label: 'About' },
  { href: '/projects', label: 'Projects' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
]

interface FooterProps {
  deferRender?: boolean
}

export async function Footer({ deferRender = false }: FooterProps = {}) {
  const [settings, services] = await Promise.all([
    getSiteSettings(),
    getPublishedServices().catch(() => []),
  ])

  const socialItems = [
    settings.socialLinks?.linkedin
      ? { href: settings.socialLinks.linkedin, icon: LinkedinIcon, label: 'LinkedIn' }
      : null,
    settings.socialLinks?.github
      ? { href: settings.socialLinks.github, icon: GithubIcon, label: 'GitHub' }
      : null,
    settings.email
      ? { href: `mailto:${settings.email}`, icon: Mail, label: 'Email' }
      : null,
  ].filter((item): item is NonNullable<typeof item> => item !== null)

  return (
    <footer
      className={`bg-dark-950 border-t border-dark-700/50${deferRender ? ' section-deferred [--section-intrinsic-height:22rem]' : ''}`}
    >
      <div className="container-custom section-padding !py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center">
                <span className="text-dark-950 font-bold text-xl">
                  {settings.siteName.charAt(0)}
                </span>
              </div>
              <span className="text-xl font-bold text-white">
                {settings.siteName}
              </span>
            </Link>
            <p className="text-gray-400 mb-6 max-w-md">
              {settings.siteDescription || DEFAULT_SITE_SETTINGS_CONTENT.siteDescription}
            </p>
            {socialItems.length > 0 && (
              <div className="flex items-center gap-4">
                {socialItems.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target={link.href.startsWith('http') ? '_blank' : undefined}
                    rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="w-10 h-10 rounded-lg bg-dark-800 flex items-center justify-center text-gray-400 hover:text-neon-blue hover:bg-dark-700 transition-all"
                    aria-label={link.label}
                  >
                    <link.icon size={20} />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="text-white font-semibold mb-4">Services</h2>
            <ul className="space-y-2">
              {services.map((service) => (
                <li key={service.slug}>
                  <Link
                    href={`/services/${service.slug}`}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-white font-semibold mb-4">Company</h2>
            <ul className="space-y-2">
              {companyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-dark-700/50 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-400 text-sm" suppressHydrationWarning>
            &copy; {new Date().getFullYear()} {settings.siteName}. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-gray-400">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
