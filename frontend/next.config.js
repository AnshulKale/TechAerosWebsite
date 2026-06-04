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

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Clickjacking protection — prevents the site being embedded in iframes
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          // Prevents browsers from sniffing MIME types
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Cross-Origin Opener Policy — isolates the browsing context from popups (fixes Lighthouse COOP warning)
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          // HSTS — force HTTPS, include subdomains (1 year)
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          // Referrer policy — don't leak full URLs to third parties
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Permissions policy — disable unused browser features
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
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
      {
        protocol: 'https',
        hostname: 'tr.rbxcdn.com',
        port: '',
        pathname: '/**',
      }
    ],
  },
};

module.exports = nextConfig;