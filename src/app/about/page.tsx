/* eslint-disable @next/next/no-img-element */
import { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { LinkedinIcon, GithubIcon } from '@/components/ui/BrandIcons'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'About | Nedcloud Solutions',
  description:
    'Michel van Kessel. CCIE Data Center #44197 for nearly 12 years, TOGAF 9 #99627 (11 years). 25+ years in Cisco Data Center networking, ACI, UCS, optical, storage, firewalls, NetScaler, upgrades, troubleshooting, cloud, and WAN.',
}

export default async function AboutPage() {
  const team = await prisma.teamMember.findMany({
    where: { published: true },
    orderBy: { order: 'asc' },
    select: {
      id: true,
      name: true,
      role: true,
      bio: true,
      image: true,
      linkedin: true,
      github: true,
      twitter: true,
    },
  })

  return (
    <>
      <Header />
      <main className="pt-20">
        <section className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="max-w-4xl mx-auto">
              <span className="text-neon-blue text-sm font-medium uppercase tracking-wider">
                About
              </span>
              <h1 className="heading-xl text-white mt-4 mb-8">
                Michel van Kessel
              </h1>

              <div className="max-w-none">
                <div className="glass-card p-8 mb-8">
                  <p className="text-gray-300 text-lg leading-relaxed">
                    I&apos;ve been working in IT infrastructure since 2000, mostly on data centers,
                    platform software, cloud, WAN, and Internet connectivity. I&apos;ve held{' '}
                    <strong className="text-white">CCIE Data Center #44197</strong> for nearly
                    12 years (since 2014) and was a Cisco Champion for 10 consecutive years
                    (2015–2025). I&apos;m also TOGAF 9 Certified (#99627, 11 years), Cisco Certified
                    DevNet Associate, certified in AI Solutions on Cisco Infrastructure Essentials,
                    and CompTIA Security+.
                  </p>
                  <p className="text-gray-300 text-lg leading-relaxed mt-4">
                    My main focus is the <strong className="text-white">Cisco Data Center networking and UCS stack</strong>,
                    including <strong className="text-white">Cisco ACI</strong>, along with the optical
                    (<strong className="text-white">DWDM/CWDM</strong>) and storage (<strong className="text-white">FC/FCoE</strong>)
                    layers underneath. I like digging into hard production problems across every hop:
                    switches, fabrics, servers, storage, firewalls, load balancers, WAN/Internet edge,
                    and platform software. I also plan and run <strong className="text-white">firmware and software upgrades</strong> safely
                    in production.
                  </p>
                  <p className="text-gray-300 text-lg leading-relaxed mt-4">
                    More recently I&apos;ve been bringing automation and <strong className="text-white">Agentic AI</strong> into
                    that work where it makes day-to-day operations faster and more reliable.
                  </p>
                </div>

                {team.length > 1 && (
                  <div className="mb-12">
                    <h2 className="text-2xl font-bold text-white mt-12 mb-6">Team</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {team.map((member) => (
                        <div key={member.id} className="glass-card p-6 flex flex-col gap-4">
                          <div className="flex items-center gap-4">
                            {member.image ? (
                              <img
                                src={member.image}
                                alt={member.name}
                                loading="lazy"
                                decoding="async"
                                className="w-16 h-16 rounded-full object-cover border border-dark-600"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center shrink-0">
                                <span className="text-dark-950 font-bold text-xl">
                                  {member.name.charAt(0)}
                                </span>
                              </div>
                            )}
                            <div>
                              <h3 className="text-lg font-semibold text-white">{member.name}</h3>
                              <p className="text-sm text-neon-blue">{member.role}</p>
                            </div>
                          </div>
                          {member.bio && (
                            <p className="text-gray-300 text-sm leading-relaxed">{member.bio}</p>
                          )}
                          {(member.linkedin || member.github || member.twitter) && (
                            <div className="flex items-center gap-3 mt-auto">
                              {member.linkedin && (
                                <a
                                  href={member.linkedin}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-gray-400 hover:text-neon-blue transition-colors"
                                  aria-label={`${member.name} on LinkedIn`}
                                >
                                  <LinkedinIcon size={18} />
                                </a>
                              )}
                              {member.github && (
                                <a
                                  href={member.github}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-gray-400 hover:text-neon-blue transition-colors"
                                  aria-label={`${member.name} on GitHub`}
                                >
                                  <GithubIcon size={18} />
                                </a>
                              )}
                              {member.twitter && (
                                <a
                                  href={member.twitter}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-gray-400 hover:text-neon-blue transition-colors"
                                >
                                  X / Twitter
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">What I Work On</h2>
                <div className="glass-card p-6 mb-6">
                  <ul className="space-y-3 text-gray-300">
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Cisco Data Center &amp; Compute:</strong> Cisco ACI, Nexus/NX-OS fabrics, and Cisco UCS (design, migrations, and day-to-day operations)
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Optical &amp; Storage Fabrics:</strong> DWDM/CWDM optical links and Fibre Channel (FC/FCoE) storage across Cisco MDS, Brocade, and NetApp
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Troubleshooting &amp; Root-Cause Analysis:</strong> Finding what&apos;s actually wrong across switches, ACI, UCS, optical links, storage, firewalls, load balancers, WAN, and platform software
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Firmware &amp; Software Upgrades:</strong> Planning and running upgrades for Cisco ACI, Nexus/NX-OS, UCS, MDS/Brocade SAN, firewalls, Citrix NetScaler, and VMware/Nutanix, with HCL checks, low downtime, and a rollback plan
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Edge, Firewalls, Load Balancers &amp; Cloud:</strong> Cisco Firepower/ASA, Palo Alto, Fortinet, Citrix NetScaler (ADC/VPX/SDX), WAN/Internet links, SDN/SD-WAN, and Azure, AWS, and GCP
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Data Center Platform Software:</strong> VMware, Nutanix, NetApp, Linux networking, and containers
                      </span>
                    </li>
                  </ul>
                </div>

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Where I Add the Most Value</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Troubleshooting &amp; Root-Cause Analysis</h3>
                    <p className="text-gray-300 text-sm">
                      Tracing cross-layer faults from optical links (DWDM/CWDM) through Nexus/ACI, UCS, FC/FCoE storage, firewalls, load balancers, WAN, and platform software until the real cause is clear.
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Firmware &amp; Software Upgrades</h3>
                    <p className="text-gray-300 text-sm">
                      Low-risk production upgrades for Cisco ACI, Nexus, UCS (Fabric Interconnects, IOMs, servers), MDS/Brocade SAN, firewalls, Citrix NetScaler, and VMware/Nutanix. HCL checks, pre-flight audits, and rollback plans included.
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Cisco ACI, Nexus &amp; UCS Architecture</h3>
                    <p className="text-gray-300 text-sm">
                      Design, migrations, and health reviews for Cisco data center fabrics and UCS compute connected to FC/FCoE SAN and DWDM/CWDM links.
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Cloud, WAN &amp; Platform Work</h3>
                    <p className="text-gray-300 text-sm">
                      Connecting on-prem data centers cleanly to the Internet, WAN, and public cloud without losing visibility, performance, or security.
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Automation &amp; Agentic AI</h2>
                <div className="glass-card p-6 mb-6">
                  <p className="text-gray-300 leading-relaxed mb-4">
                    I approach automation and Agentic AI as an infrastructure operator: focus on reliability, visibility, and simple guardrails that actually save time.
                  </p>
                  <ul className="space-y-3 text-gray-300">
                    <li className="flex items-start">
                      <span className="text-neon-green mr-2">→</span>
                      <span>AI-assisted diagnostics to sift through telemetry, traffic, and incident logs faster</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-green mr-2">→</span>
                      <span>Infrastructure-as-Code and DevNet automation with proper testing and rollback paths</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-green mr-2">→</span>
                      <span>Self-hosted LLM and RAG setups running on solid infrastructure</span>
                    </li>
                  </ul>
                  <p className="text-gray-300 leading-relaxed mt-4">
                    I design the solution and stay involved to build, upgrade, and debug it with your team.
                  </p>
                </div>

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Skills &amp; Expertise</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {[
                    'CCIE Data Center #44197',
                    'Cisco ACI & Nexus',
                    'Cisco UCS Server Stack',
                    'Analytical Troubleshooting',
                    'Firmware & SW Upgrades',
                    'DWDM / CWDM Optical',
                    'Cisco MDS · Brocade (FC/FCoE)',
                    'Firepower/ASA · Palo Alto · Fortinet',
                    'Citrix NetScaler (ADC/VPX/SDX)',
                    'VMware · Nutanix · NetApp',
                    'WAN, Internet Edge & Cloud',
                    'Automation & Agentic AI',
                  ].map((skill) => (
                    <div key={skill} className="glass-card p-3 text-center">
                      <span className="text-gray-300 text-sm">{skill}</span>
                    </div>
                  ))}
                </div>

                <h2 className="text-2xl font-bold text-white mt-8 mb-4">Languages</h2>
                <div className="flex flex-wrap gap-4">
                  {[
                    { lang: 'Dutch', level: 'Native' },
                    { lang: 'English', level: 'Professional' },
                    { lang: 'Portuguese', level: 'Professional' },
                    { lang: 'Spanish', level: 'Elementary' },
                    { lang: 'German', level: 'Elementary' },
                    { lang: 'Italian', level: 'Elementary' },
                  ].map(({ lang, level }) => (
                    <div key={lang} className="glass-card px-4 py-2">
                      <span className="text-gray-200">{lang}</span>
                      <span className="text-gray-400 text-sm ml-2">({level})</span>
                    </div>
                  ))}
                </div>

                <h2 className="text-2xl font-bold text-white mt-8 mb-4">Certifications</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    'CCIE Data Center #44197 (since 2014)',
                    'Cisco Champion 2015–2025',
                    'Cisco Certified DevNet Associate',
                    'AI Solutions on Cisco Infrastructure Essentials',
                    'TOGAF 9 Certified #99627 (11 years)',
                    'CompTIA Security+',
                    'Microsoft Azure Fundamentals',
                    'LFS211: Linux Networking and Administration',
                  ].map((cert) => (
                    <div key={cert} className="glass-card p-4">
                      <span className="text-gray-200">{cert}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
