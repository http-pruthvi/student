/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@cea/shared'],
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  },
  images: {
    domains: ['localhost'],
  },
  // i18n configuration
  i18n: {
    locales: ['en', 'hi', 'bn', 'ta', 'te', 'mr', 'kn', 'gu', 'ml', 'pa'],
    defaultLocale: 'en',
    localeDetection: false, // We handle this with i18next
  },
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    return [
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;