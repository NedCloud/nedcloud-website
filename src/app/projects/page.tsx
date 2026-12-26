import { Metadata } from 'next'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Projects as ProjectsSection } from '@/components/sections/Projects'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Projects | Nedcloud Solutions',
  description:
    'Selected engagements in Cisco Data Center infrastructure, ACI, UCS, cloud & WAN connectivity, troubleshooting, and automation.',
}

export default function ProjectsPage() {
  return (
    <>
      <Header />
      <main className="pt-20">
        <section className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="text-center max-w-3xl mx-auto">
              <span className="text-neon-cyan text-sm font-medium uppercase tracking-wider">
                Portfolio
              </span>
              <h1 className="heading-xl text-white mt-4 mb-6">
                Projects
              </h1>
              <p className="text-gray-400 text-lg">
                Selected engagements across Cisco Data Center infrastructure, migrations,
                troubleshooting, cloud connectivity, and automation.
              </p>
            </div>
          </div>
        </section>
        <ProjectsSection showHeader={false} />
      </main>
      <Footer />
    </>
  )
}
