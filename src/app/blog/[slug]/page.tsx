/* eslint-disable @next/next/no-img-element */
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Calendar, User } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { sanitizeHtml } from '@/lib/sanitize'
import { getSiteSettings } from '@/lib/site-settings'

export const dynamic = 'force-dynamic'

interface BlogPostPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params
  const [post, settings] = await Promise.all([
    prisma.post.findUnique({
      where: { slug },
      select: { title: true, excerpt: true, published: true },
    }),
    getSiteSettings(),
  ])

  if (!post || !post.published) {
    return { title: 'Post Not Found' }
  }

  return {
    title: `${post.title} | ${settings.siteName}`,
    description: post.excerpt ?? undefined,
  }
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params
  const post = await prisma.post.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true } },
    },
  })

  if (!post || !post.published) {
    notFound()
  }

  const publishedDate = (post.publishedAt ?? post.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <>
      <Header />
      <main className="pt-20">
        <article className="py-24 mesh-background">
          <div className="container-custom section-padding">
            <div className="max-w-3xl mx-auto">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Blog
              </Link>

              <h1 className="heading-xl text-white mb-6">{post.title}</h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 mb-8">
                <span className="inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-neon-purple" />
                  {publishedDate}
                </span>
                {post.author?.name && (
                  <span className="inline-flex items-center gap-2">
                    <User className="w-4 h-4 text-neon-purple" />
                    {post.author.name}
                  </span>
                )}
              </div>

              {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-8">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-3 py-1 text-xs rounded-full bg-dark-800 border border-dark-700 text-gray-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {post.coverImage && (
                <div className="aspect-video rounded-xl overflow-hidden border border-dark-700/50 mb-10 bg-dark-800">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="glass-card p-8">
                <div
                  className="prose prose-invert max-w-none"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeHtml(post.content.replace(/\n/g, '<br />')),
                  }}
                />
              </div>
            </div>
          </div>
        </article>
      </main>
      <Footer />
    </>
  )
}
