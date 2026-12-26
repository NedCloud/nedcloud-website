import { Metadata } from 'next'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Services as ServicesSection } from '@/components/sections/Services'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Services | Nedcloud Solutions',
  description:
    'Data center design, Cisco ACI & UCS, DWDM/CWDM optical and FC/FCoE storage, troubleshooting, firmware & software upgrades, cloud, WAN, and automation by Michel van Kessel.',
}

export default function ServicesPage() {
  return (
    <>
      <Header />
      <main className="pt-20">
        <section className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="text-center max-w-3xl mx-auto">
              <span className="text-neon-blue text-sm font-medium uppercase tracking-wider">
                Services
              </span>
              <h1 className="heading-xl text-white mt-4 mb-6">
                How I Can Help
              </h1>
              <p className="text-gray-400 text-lg">
                Architecture, firmware upgrades, and deep troubleshooting for Cisco data
                centers, storage, WAN, and cloud.
              </p>
            </div>
          </div>
        </section>
        <ServicesSection showHeader={false} />
      </main>
      <Footer />
    </>
  )
}
