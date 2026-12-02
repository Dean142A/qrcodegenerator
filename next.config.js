/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next.js 14.1+ uses serverExternalPackages; older 14.x uses experimental.serverComponentsExternalPackages
  serverExternalPackages: ['@prisma/client', 'prisma', 'bcryptjs'],
  images: {
    remotePatterns: [],
  },
}

module.exports = nextConfig
