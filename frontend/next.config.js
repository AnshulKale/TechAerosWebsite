/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-0252c6c1aaf84efbb73881a47c2f3daf.r2.dev',
        port: '',
        pathname: '/**', // This allows any image path from this hostname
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