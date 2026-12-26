/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { Card } from '@/components/ui/Card'

interface ProjectsProps {
  limit?: number
  showHeader?: boolean
  deferRender?: boolean
}

export async function Projects({
  limit,
  showHeader = true,
  deferRender = false,
}: ProjectsProps = {}) {
  const projects = await prisma.project.findMany({
    where: { published: true },
    orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
    take: limit,
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      image: true,
      technologies: true,
      featured: true,
    },
  })

  if (limit && projects.length === 0) {
    return null
  }

  const deferredClass = deferRender
    ? projects.length === 0
      ? ' section-deferred [--section-intrinsic-height:24rem]'
      : ' section-deferred [--section-intrinsic-height:44rem]'
    : ''

  return (
    <section className={`py-24 bg-dark-900${deferredClass}`}>
      <div className="container-custom section-padding">
        {showHeader && (
          <div className="text-center mb-16">
            <span className="text-neon-cyan text-sm font-medium uppercase tracking-wider">
              Portfolio
            </span>
            <h2 className="heading-lg text-white mt-4 mb-6">
              Featured Projects
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Selected engagements across Cisco Data Center infrastructure, migrations,
              troubleshooting, cloud connectivity, and automation.
            </p>
          </div>
        )}

        {projects.length === 0 ? (
          <div className="glass-card p-12 text-center max-w-2xl mx-auto space-y-4">
            <p className="text-gray-300">
              Detailed case studies are being prepared. Get in touch to hear about recent
              Cisco ACI, Nexus, UCS, optical/storage, upgrade, and troubleshooting engagements.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 text-neon-cyan hover:text-white transition-colors font-medium"
            >
              Discuss your environment
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Link key={project.id} href={`/projects/${project.slug}`} className="group">
                <Card className="h-full flex flex-col cursor-pointer">
                  <div className="aspect-video bg-dark-700 rounded-lg mb-4 overflow-hidden">
                    {project.image ? (
                      <img
                        src={project.image}
                        alt={project.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-neon-blue/20 to-neon-purple/20 flex items-center justify-center">
                        <span className="text-gray-300 text-sm font-medium px-4 text-center">
                          {project.title}
                        </span>
                      </div>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-neon-cyan transition-colors flex items-center gap-2">
                    <span className="flex-1">{project.title}</span>
                    <ArrowRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
                  </h3>
                  <p className="text-gray-400 text-sm flex-1 mb-4">
                    {project.description}
                  </p>
                  {project.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {project.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-1 text-xs rounded bg-dark-700 text-gray-300"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              </Link>
            ))}
          </div>
        )}

        {limit && projects.length > 0 && (
          <div className="text-center mt-12">
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 text-neon-cyan hover:text-white transition-colors font-medium"
            >
              View all projects
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
