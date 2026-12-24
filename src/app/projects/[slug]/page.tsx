/* eslint-disable @next/next/no-img-element */
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ExternalLink, Calendar } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Button } from '@/components/ui/Button'
import { GithubIcon } from '@/components/ui/BrandIcons'
import { sanitizeHtml } from '@/lib/sanitize'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

interface ProjectPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params
  const [project, settings] = await Promise.all([
    prisma.project.findUnique({
      where: { slug },
      select: { title: true, description: true, published: true },
    }),
    getSiteSettings(),
  ])

  if (!project || !project.published) {
    return { title: 'Project Not Found' }
  }

  return {
    title: `${project.title} | ${settings.siteName}`,
    description: project.description,
  }
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { slug } = await params
  const project = await prisma.project.findUnique({
    where: { slug },
    include: {
      service: { select: { title: true, slug: true, published: true } },
    },
  })

  if (!project || !project.published) {
    notFound()
  }

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })

  return (
    <>
      <Header />
      <main className="pt-20">
        <section className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="max-w-4xl mx-auto">
              <Link
                href="/projects"
                className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Projects
              </Link>

              <h1 className="heading-xl text-white mb-4">{project.title}</h1>
              <p className="text-xl text-gray-400 mb-8">{project.description}</p>

              <div className="flex flex-wrap items-center gap-4 mb-8">
                {(project.startDate || project.endDate) && (
                  <span className="inline-flex items-center gap-2 text-sm text-gray-400">
                    <Calendar className="w-4 h-4 text-neon-cyan" />
                    {project.startDate ? formatDate(project.startDate) : ''}
                    {project.startDate && project.endDate ? ' – ' : ''}
                    {project.endDate ? formatDate(project.endDate) : project.startDate ? ' – Present' : ''}
                  </span>
                )}
                {project.service?.published && (
                  <Link
                    href={`/services/${project.service.slug}`}
                    className="px-3 py-1 text-xs rounded-full bg-neon-blue/10 border border-neon-blue/20 text-neon-blue hover:bg-neon-blue/20 transition-colors"
                  >
                    {project.service.title}
                  </Link>
                )}
              </div>

              {project.image && (
                <div className="aspect-video rounded-xl overflow-hidden border border-dark-700/50 mb-10 bg-dark-800">
                  <img
                    src={project.image}
                    alt={project.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {project.content && (
                <div className="glass-card p-8 mb-10">
                  <div
                    className="prose prose-invert max-w-none"
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(project.content.replace(/\n/g, '<br />')),
                    }}
                  />
                </div>
              )}

              {project.technologies.length > 0 && (
                <div className="mb-10">
                  <h2 className="heading-md text-white mb-4">Technologies</h2>
                  <div className="flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="px-3 py-1.5 text-sm rounded-lg bg-dark-800/80 border border-dark-700 text-gray-200"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-4">
                {project.url && (
                  <a href={project.url} target="_blank" rel="noopener noreferrer">
                    <Button variant="primary" iconRight={<ExternalLink size={16} />}>
                      Visit Project
                    </Button>
                  </a>
                )}
                {project.github && (
                  <a href={project.github} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" iconLeft={<GithubIcon size={16} />}>
                      Source Code
                    </Button>
                  </a>
                )}
                <Link href="/contact">
                  <Button variant="secondary">Discuss a Similar Project</Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
