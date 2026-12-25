/* eslint-disable @next/next/no-img-element */
import { Quote, Star } from 'lucide-react'
import { prisma } from '@/lib/prisma'

interface TestimonialsProps {
  deferRender?: boolean
}

export async function Testimonials({ deferRender = false }: TestimonialsProps = {}) {
  const testimonials = await prisma.testimonial.findMany({
    where: { approved: true, featured: true },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      role: true,
      company: true,
      content: true,
      avatar: true,
      rating: true,
    },
  })

  if (testimonials.length === 0) {
    return null
  }

  return (
    <section
      className={`py-24 bg-dark-950${deferRender ? ' section-deferred [--section-intrinsic-height:34rem]' : ''}`}
    >
      <div className="container-custom section-padding">
        <div className="text-center mb-16">
          <span className="text-neon-purple text-sm font-medium uppercase tracking-wider">
            Testimonials
          </span>
          <h2 className="heading-lg text-white mt-4 mb-6">
            What Clients Say
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Trusted by organizations across industries for infrastructure and AI solutions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-dark-800/50 backdrop-blur-sm rounded-xl p-6 border border-dark-700/50"
            >
              <Quote className="w-8 h-8 text-neon-blue/30 mb-4" />
              <p className="text-gray-300 mb-6 italic line-clamp-4">
                &quot;{testimonial.content}&quot;
              </p>
              <div className="flex items-center gap-4">
                {testimonial.avatar ? (
                  <img
                    src={testimonial.avatar}
                    alt={testimonial.name}
                    loading="lazy"
                    decoding="async"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center">
                    <span className="text-dark-950 font-semibold">
                      {testimonial.name.charAt(0)}
                    </span>
                  </div>
                )}
                <div>
                  <div className="font-semibold text-white">{testimonial.name}</div>
                  <div className="text-sm text-gray-400">
                    {testimonial.role}
                    {testimonial.company && `, ${testimonial.company}`}
                  </div>
                </div>
              </div>
              <div className="flex gap-1 mt-4">
                {Array.from({ length: testimonial.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
