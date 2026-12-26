import { cache } from 'react'
import { prisma } from '@/lib/prisma'

export const getPublishedServices = cache(async () => {
  return prisma.service.findMany({
    where: { published: true },
    orderBy: { order: 'asc' },
    select: {
      id: true,
      title: true,
      slug: true,
      description: true,
      icon: true,
      order: true,
    },
  })
})

export const getServiceBySlug = cache(async (slug: string) => {
  return prisma.service.findUnique({
    where: { slug },
  })
})

export const getProjectBySlug = cache(async (slug: string) => {
  return prisma.project.findUnique({
    where: { slug },
    include: {
      service: { select: { title: true, slug: true, published: true } },
    },
  })
})

export const getPostBySlug = cache(async (slug: string) => {
  return prisma.post.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true } },
    },
  })
})

export const getPublishedProjectCount = cache(async () => {
  return prisma.project.count({
    where: { published: true },
  })
})
