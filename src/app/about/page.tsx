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
    'Michel van Kessel — CCIE Data Center #44197 for nearly 12 years. Analytical specialist in Cisco Data Center networking, ACI, UCS, DWDM/CWDM, FC/FCoE, firewalls, load balancers, firmware & software upgrades, troubleshooting, cloud, WAN, and Agentic AI.',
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
                    I&apos;ve worked in enterprise IT since 2000 — over 25 years focused on data center
                    infrastructure, data center platform software, cloud, WAN, and Internet connectivity.
                    I&apos;ve held <strong className="text-white">CCIE Data Center #44197</strong> for
                    nearly 12 years (since 2014) and was recognized as a Cisco Champion for 10 consecutive
                    years (2015–2025), alongside Cisco Certified DevNet Associate, AI Solutions on Cisco
                    Infrastructure Essentials, TOGAF, and CompTIA Security+.
                  </p>
                  <p className="text-gray-300 text-lg leading-relaxed mt-4">
                    My top area of expertise is the <strong className="text-white">Cisco Data Center networking and server (UCS) stack</strong>,
                    including <strong className="text-white">Cisco ACI</strong> — together with the optical
                    (<strong className="text-white">DWDM/CWDM</strong>) and storage (<strong className="text-white">FC/FCoE</strong>)
                    layers that connect them. I bring a strongly <strong className="text-white">analytical mindset</strong> to
                    deep troubleshooting across every hop — switches, fabrics, servers, storage, firewalls,
                    load balancers, WAN/Internet edge, and platform software — as well as planning and
                    executing high-stakes <strong className="text-white">firmware and software upgrades</strong> safely
                    in production.
                  </p>
                  <p className="text-gray-300 text-lg leading-relaxed mt-4">
                    That hands-on foundation taught me how mission-critical systems actually behave under
                    load, fail, and recover. Today I also extend that expertise into practical automation
                    and <strong className="text-white">Agentic AI</strong> for infrastructure operations
                    and modern platforms.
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

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Core Infrastructure Expertise</h2>
                <div className="glass-card p-6 mb-6">
                  <ul className="space-y-3 text-gray-300">
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Cisco Data Center &amp; Compute:</strong> Cisco ACI, Nexus/NX-OS fabrics, and the Cisco UCS server stack — design, migration, and lifecycle operations
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Optical &amp; Storage Fabrics:</strong> DWDM/CWDM optical transport and Fibre Channel (FC) / FCoE storage networking across Cisco MDS, Brocade, and NetApp
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Analytical Troubleshooting &amp; Root-Cause Analysis:</strong> Methodical, evidence-driven diagnostics across switches, ACI, UCS, optical links, storage fabrics, firewalls, load balancers, WAN/Internet edge, and platform software
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Firmware &amp; Software Upgrades:</strong> End-to-end lifecycle upgrades for Cisco ACI, Nexus/NX-OS, Cisco UCS, Cisco MDS/Brocade SAN, firewalls, Citrix NetScaler, and data center platform software — with compatibility validation, minimal-downtime execution, and clean rollback plans
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Edge, Firewalls, Load Balancers &amp; Cloud:</strong> Cisco Firepower/ASA, Palo Alto, Fortinet, Citrix NetScaler (ADC/VPX/SDX), WAN/Internet connectivity, SDN/SD-WAN, and hybrid/multi-cloud (Azure, AWS, GCP)
                      </span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-blue mr-2">•</span>
                      <span>
                        <strong className="text-white">Data Center Platform Software:</strong> VMware, Nutanix, NetApp storage, Linux networking, and containerized workloads
                      </span>
                    </li>
                  </ul>
                </div>

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Where I Add the Most Value</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Analytical Troubleshooting &amp; Root-Cause Analysis</h3>
                    <p className="text-gray-300 text-sm">
                      Methodical, cross-layer fault analysis across optical links (DWDM/CWDM), Nexus/ACI fabrics, UCS servers, FC/FCoE storage, firewalls, load balancers, WAN, and platform software — getting to the true root cause, not guesswork.
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Firmware &amp; Software Upgrades</h3>
                    <p className="text-gray-300 text-sm">
                      Structured, low-risk production upgrades across Cisco ACI, Nexus, UCS (Fabric Interconnects, IOMs, servers), Cisco MDS/Brocade SAN, firewalls, Citrix NetScaler, and VMware/Nutanix platform software — including HCL checks, pre-flight audits, and rollback planning.
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Cisco ACI, Nexus &amp; UCS Architecture</h3>
                    <p className="text-gray-300 text-sm">
                      Design, migrations, and health reviews for Cisco Data Center fabrics and unified compute integrated with FC/FCoE SAN and DWDM/CWDM interconnects.
                    </p>
                  </div>
                  <div className="glass-card p-5">
                    <h3 className="text-neon-blue font-semibold mb-2">Cloud, WAN &amp; Platform Modernization</h3>
                    <p className="text-gray-300 text-sm">
                      Connecting on-premises data centers reliably to Internet, WAN, and public cloud platforms without sacrificing visibility, performance, or security.
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Modern Extension: Automation &amp; Agentic AI</h2>
                <div className="glass-card p-6 mb-6">
                  <p className="text-gray-300 leading-relaxed mb-4">
                    Because I come from decades of running and troubleshooting real data center environments, I approach automation and Agentic AI from an operator&apos;s perspective — focusing on reliability, observability, and clear guardrails rather than hype.
                  </p>
                  <ul className="space-y-3 text-gray-300">
                    <li className="flex items-start">
                      <span className="text-neon-green mr-2">→</span>
                      <span>AI-assisted operations and diagnostics that help teams analyze telemetry, traffic, and incidents faster</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-green mr-2">→</span>
                      <span>Infrastructure-as-Code and DevNet automation with clear testing, validation, and rollback paths</span>
                    </li>
                    <li className="flex items-start">
                      <span className="text-neon-green mr-2">→</span>
                      <span>Secure, governed LLM and RAG deployments built on solid infrastructure foundations</span>
                    </li>
                  </ul>
                  <p className="text-gray-300 leading-relaxed mt-4">
                    As a Lead Technical Consultant and Senior Engineer, I bridge architecture and hands-on execution — partnering directly with your team to design solutions, resolve hard incidents, and deliver cleanly into production.
                  </p>
                </div>

                <h2 className="text-2xl font-bold text-white mt-8 mb-4">Experience</h2>
                <div className="space-y-4">
                  <div className="glass-card p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-semibold text-neon-blue">Routz</h3>
                        <p className="text-gray-400">IT Consulting &amp; Infrastructure</p>
                      </div>
                      <span className="text-gray-400 text-sm">Netherlands</span>
                    </div>
                    <p className="text-gray-300 mt-2">
                      Principal consulting for enterprise clients across industries, specializing in
                      Cisco Data Center infrastructure (ACI, Nexus, UCS), optical and storage fabrics,
                      WAN/cloud connectivity, migrations, and complex network troubleshooting.
                    </p>
                  </div>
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
                    'TOGAF Certified',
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
