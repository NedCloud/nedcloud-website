import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Hero } from '@/components/sections/Hero'
import { Services } from '@/components/sections/Services'
import { Projects } from '@/components/sections/Projects'
import { Testimonials } from '@/components/sections/Testimonials'
import { Contact } from '@/components/sections/Contact'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const settings = await getSiteSettings()

  return (
    <>
      <Header />
      <main>
        <Hero />
        <Services deferRender />
        <Projects limit={3} deferRender />
        <Testimonials deferRender />
        <Contact
          contactEmail={settings.email}
          contactLocation={settings.address}
          deferRender
        />
      </main>
      <Footer deferRender />
    </>
  )
}
