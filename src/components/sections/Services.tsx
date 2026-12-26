import { Activity, Brain, Server, Cloud, Code, ArrowRight, Cpu, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { getPublishedServices } from '@/lib/content'
import { Card } from '@/components/ui/Card'

const iconMap: Record<string, typeof Cpu> = {
  brain: Brain,
  server: Server,
  cloud: Cloud,
  code: Code,
  activity: Activity,
  refresh: RefreshCw,
}

const colorMap: Record<string, string> = {
  brain: 'text-neon-purple',
  server: 'text-neon-blue',
  cloud: 'text-neon-purple',
  code: 'text-neon-green',
  activity: 'text-neon-cyan',
  refresh: 'text-neon-green',
}

interface ServicesProps {
  showHeader?: boolean
  deferRender?: boolean
}

export async function Services({
  showHeader = true,
  deferRender = false,
}: ServicesProps = {}) {
  const services = await getPublishedServices()

  if (services.length === 0) {
    return null
  }

  return (
    <section
      className={`py-24 bg-dark-950${deferRender ? ' section-deferred [--section-intrinsic-height:40rem]' : ''}`}
    >
      <div className="container-custom section-padding">
        {showHeader && (
          <div className="text-center mb-16">
            <span className="text-neon-blue text-sm font-medium uppercase tracking-wider">
              Services
            </span>
            <h2 className="heading-lg text-white mt-4 mb-6">
              How I Can Help
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Nearly 12 years as a CCIE Data Center specialist — deeply analytical
              troubleshooting, complex firmware &amp; software upgrades, and end-to-end
              architecture across Cisco ACI, UCS, optical, storage, cloud, and WAN,
              extended with practical Agentic AI.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((service) => {
            const IconComponent = iconMap[service.icon || ''] || Cpu
            const color = colorMap[service.icon || ''] || 'text-neon-blue'

            return (
              <Link key={service.id} href={`/services/${service.slug}`}>
                <Card className="h-full cursor-pointer group">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg bg-dark-700 ${color}`}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-neon-blue transition-colors flex items-center gap-2">
                        {service.title}
                        <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      </h3>
                      <p className="text-gray-400 text-sm">
                        {service.description}
                      </p>
                    </div>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
