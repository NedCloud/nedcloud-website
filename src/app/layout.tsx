import Script from 'next/script'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { getSiteSettings } from '@/lib/site-settings'
import './globals.css'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings()
  const title = settings.siteTagline
    ? `${settings.siteName} | ${settings.siteTagline}`
    : settings.siteName
  const description =
    settings.siteDescription ||
    'Expert consulting in Agentic AI, Infrastructure, and Full-Stack Development.'

  return {
    title,
    description,
    keywords: [
      'Agentic AI',
      'Infrastructure Consulting',
      'Cloud',
      'Data Center',
      'Full-Stack Development',
      'Cisco',
      'CCIE',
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <Script
          strategy="afterInteractive"
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon={{ token: '863e7307252d4651ae375b17bd752093' }}
          type="module"
          defer
          crossOrigin="anonymous"
        />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}
