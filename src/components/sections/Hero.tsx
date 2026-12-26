import { ArrowRight, Cpu, Layers, Network, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

const highlights = [
  { icon: ShieldCheck, label: '~12 Years (#44197)', value: 'CCIE Data Center' },
  { icon: Network, label: 'ACI · Nexus · UCS', value: 'Cisco DC Stack' },
  { icon: Layers, label: 'DWDM · FC/FCoE · FW/LB', value: 'Analyze & Troubleshoot' },
  { icon: Cpu, label: 'Firmware/SW · Cloud · AI', value: 'Upgrades & Modern Ops' },
]

export const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center mesh-background overflow-hidden pt-20">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-dark-950/50 to-dark-950" />

      <div className="container-custom section-padding relative z-10">
        <div className="max-w-4xl mx-auto text-center">
          <div>
            <span className="inline-block px-4 py-2 rounded-full bg-dark-800/50 border border-dark-700 text-neon-blue text-sm font-medium mb-6">
              CCIE Data Center #44197 · 25+ Years in Enterprise Infrastructure
            </span>
          </div>

          <h1 className="heading-xl text-white mb-6">
            Enterprise Data Centers,{' '}
            <span className="gradient-text">Engineered &amp; Solved</span>{' '}
            End to End
          </h1>

          <p className="text-xl text-gray-400 mb-8 max-w-3xl mx-auto">
            I&apos;m Michel van Kessel — a CCIE Data Center holder for nearly 12 years with a
            deeply analytical approach to infrastructure. I architect, analyze, troubleshoot,
            and run complex firmware &amp; software upgrades across Cisco Data Center, ACI,
            UCS, optical (DWDM/CWDM), storage (FC/FCoE), firewall, load balancer, cloud, and
            WAN environments — extended with practical Agentic AI automation.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link href="/contact">
              <Button variant="primary" iconRight={<ArrowRight size={18} />}>
                Discuss Your Infrastructure
              </Button>
            </Link>
            <Link href="/services">
              <Button variant="secondary">Explore Services</Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
            {highlights.map((item) => (
              <div
                key={item.value}
                className="glass-card px-4 py-4 text-center"
              >
                <item.icon className="w-6 h-6 text-neon-blue mx-auto mb-2" />
                <div className="text-lg font-semibold text-white">{item.value}</div>
                <div className="text-sm text-gray-400">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-dark-950 to-transparent" />
    </section>
  )
}
