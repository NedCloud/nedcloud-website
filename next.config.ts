import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  output: process.env.NODE_ENV === 'production' ? 'standalone' : undefined,
  allowedDevOrigins: ['192.168.10.200', 'www.nedcloudsolutions.nl', 'nedcloudsolutions.nl', '127.0.0.1'],
  experimental: {
    inlineCss: true,
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/services/agentic-ai',
        destination: '/services/cloud-ai',
        permanent: true,
      },
      {
        source: '/services/cloud',
        destination: '/services/cloud-ai',
        permanent: true,
      },
      {
        source: '/services/fullstack',
        destination: '/services',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/admin/login',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate',
          },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ]
  },
}

export default nextConfig