/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'media.gametora.com',
        pathname: '/umamusume/**',
      },
    ],
  },
};

module.exports = nextConfig;
