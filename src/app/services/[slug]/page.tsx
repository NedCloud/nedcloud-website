import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedProjectCount, getServiceBySlug } from '@/lib/content'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Activity, ArrowRight, Brain, Check, Cpu, Server, Cloud, Code, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { renderMarkdown } from '@/lib/sanitize'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

const iconMap: Record<string, typeof Cpu> = {
  brain: Brain,
  server: Server,
  cloud: Cloud,
  code: Code,
  activity: Activity,
  refresh: RefreshCw,
}

interface ServicePageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params
  const [service, settings] = await Promise.all([
    getServiceBySlug(slug),
    getSiteSettings(),
  ])

  if (!service || !service.published) {
    return { title: 'Service Not Found' }
  }

  return {
    title: `${service.title} | ${settings.siteName}`,
    description: service.description,
  }
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params
  const [service, publishedProjectCount] = await Promise.all([
    getServiceBySlug(slug),
    getPublishedProjectCount(),
  ])

  if (!service || !service.published) {
    notFound()
  }

  const IconComponent = iconMap[service.icon || ''] || Cpu

  return (
    <>
      <Header />
      <main className="pt-20">
        <section className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="max-w-4xl mx-auto">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
              >
                <ArrowRight className="w-4 h-4 rotate-180" />
                Back to Services
              </Link>

              <div className="flex items-center gap-4 mb-6">
                <div className="p-4 rounded-xl bg-dark-800 border border-dark-700">
                  <IconComponent className="w-8 h-8 text-neon-blue" />
                </div>
                <h1 className="heading-xl text-white">{service.title}</h1>
              </div>

              <p className="text-xl text-gray-400 mb-12">
                {service.description}
              </p>

              <div className="glass-card p-8 mb-12">
                <div
                  className="markdown-content max-w-none"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(service.content) }}
                />
              </div>

              {service.features.length > 0 && (
                <div className="mb-12">
                  <h2 className="heading-md text-white mb-6">Key Features</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {service.features.map((feature: string, index: number) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-4 bg-dark-800/50 rounded-lg border border-dark-700/50"
                      >
                        <Check className="w-5 h-5 text-neon-green flex-shrink-0" />
                        <span className="text-gray-200">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/contact">
                  <Button variant="primary" iconRight={<ArrowRight size={18} />}>
                    Discuss Your Infrastructure
                  </Button>
                </Link>
                {publishedProjectCount > 0 ? (
                  <Link href="/projects">
                    <Button variant="secondary">View Projects</Button>
                  </Link>
                ) : (
                  <Link href="/about">
                    <Button variant="secondary">About Michel van Kessel</Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}