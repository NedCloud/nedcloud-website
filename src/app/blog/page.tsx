/* eslint-disable @next/next/no-img-element */
import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Calendar } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Card } from '@/components/ui/Card'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Blog | Nedcloud Solutions',
  description:
    'Technical notes and insights on Cisco Data Center infrastructure, ACI, UCS, networking, troubleshooting, and practical Agentic AI.',
}

export default async function BlogPage() {
  const posts = await prisma.post.findMany({
    where: { published: true },
    orderBy: [{ featured: 'desc' }, { publishedAt: 'desc' }, { createdAt: 'desc' }],
    include: {
      author: { select: { name: true } },
    },
  })

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

  return (
    <>
      <Header />
      <main className="pt-20">
        <section className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-neon-purple text-sm font-medium uppercase tracking-wider">
                Blog
              </span>
              <h1 className="heading-xl text-white mt-4 mb-6">
                Articles &amp; Insights
              </h1>
              <p className="text-gray-400 text-lg">
                Technical notes on Data Center infrastructure, Cisco ACI &amp; UCS,
                networking, troubleshooting, and practical Agentic AI.
              </p>
            </div>

            {posts.length === 0 ? (
              <div className="glass-card p-12 text-center max-w-2xl mx-auto">
                <p className="text-gray-400">
                  No published articles yet. Check back soon for notes on Data Center
                  infrastructure, Cisco ACI &amp; UCS troubleshooting, and practical AI automation.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {posts.map((post) => (
                  <Link key={post.id} href={`/blog/${post.slug}`} className="group">
                    <Card className="h-full flex flex-col cursor-pointer">
                      {post.coverImage && (
                        <div className="aspect-video rounded-lg overflow-hidden mb-4 bg-dark-700">
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDate(post.publishedAt ?? post.createdAt)}</span>
                        {post.author?.name && (
                          <>
                            <span>•</span>
                            <span>{post.author.name}</span>
                          </>
                        )}
                      </div>
                      <h2 className="text-lg font-semibold text-white mb-2 group-hover:text-neon-purple transition-colors flex items-start gap-2">
                        <span className="flex-1">{post.title}</span>
                        <ArrowRight className="w-4 h-4 mt-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0" />
                      </h2>
                      {post.excerpt && (
                        <p className="text-gray-400 text-sm flex-1 mb-4 line-clamp-3">
                          {post.excerpt}
                        </p>
                      )}
                      {post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-auto">
                          {post.tags.map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-1 text-xs rounded bg-dark-700 text-gray-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
