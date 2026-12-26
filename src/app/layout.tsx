import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getSiteSettings } from '@/lib/site-settings'
import { DEFAULT_SITE_SETTINGS_CONTENT } from '../../prisma/content'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  const title = settings.siteTagline
    ? `${settings.siteName} | ${settings.siteTagline}`
    : settings.siteName
  const description =
    settings.siteDescription || DEFAULT_SITE_SETTINGS_CONTENT.siteDescription

  return {
    title,
    description,
    keywords: [
      'CCIE Data Center',
      'Cisco ACI',
      'Cisco UCS',
      'Cisco MDS',
      'Brocade',
      'Data Center Infrastructure',
      'DWDM',
      'CWDM',
      'FC',
      'FCoE',
      'Network Troubleshooting',
      'Firmware Upgrades',
      'Software Upgrades',
      'Cisco Firepower',
      'Citrix NetScaler',
      'Nutanix',
      'Firewalls',
      'Load Balancers',
      'Cloud & WAN',
      'Agentic AI',
    ],
    authors: [{ name: 'Michel van Kessel' }],
    openGraph: {
      title,
      description,
      type: 'website',
      locale: 'en_US',
    },
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await headers()
  const settings = await getSiteSettings()

  return (
    <html
      lang="en"
      className="dark"
      data-theme={settings.theme}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
