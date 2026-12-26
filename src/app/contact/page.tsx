import { Metadata } from 'next'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Contact as ContactSection } from '@/components/sections/Contact'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Contact | Nedcloud Solutions',
  description:
    'Get in touch with Michel van Kessel at Nedcloud Solutions to discuss your data center, Cisco ACI/UCS, networking, cloud, or automation project.',
}

export default async function ContactPage() {
  const settings = await getSiteSettings()

  return (
    <>
      <Header />
      <main className="pt-20">
        <ContactSection
          contactEmail={settings.email}
          contactLocation={settings.address}
        />
      </main>
      <Footer />
    </>
  )
}
