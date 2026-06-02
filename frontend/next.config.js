/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        // All /cdn/* requests are proxied to R2 server-side.
        // The R2 domain is never sent to the browser.
        source: '/cdn/:path*',
        destination: `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/:path*`,
      },
    ];
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-0252c6c1aaf84efbb73881a47c2f3daf.r2.dev',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '0d82d0939782c66b67307a15b3e83883.r2.cloudflarestorage.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'techaeros-assets.0d82d0939782c66b67307a15b3e83883.r2.cloudflarestorage.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

module.exports = nextConfig;