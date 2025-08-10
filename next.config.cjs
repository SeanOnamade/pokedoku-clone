const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['raw.githubusercontent.com', 'pokeapi.co'],
    // Advanced image optimization (disabled for now, can be enabled later)
    // formats: ['image/webp', 'image/avif'],
    // minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
  },
  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react', 'fuse.js'],
    scrollRestoration: true,
  },
  // Optimize bundle
  webpack: (config, { dev, isServer }) => {
    // Only apply optimizations in production
    if (!dev && !isServer) {
      // Tree shake unused Lucide icons
      config.resolve.alias = {
        ...config.resolve.alias,
        'lucide-react': 'lucide-react/dist/esm/icons'
      };
      
      // Optimize splitting
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
          },
          pokemon: {
            test: /[\\/]src[\\/](lib|components)[\\/](pokemon|search|fuzzy)/,
            name: 'pokemon',
            chunks: 'all',
            priority: 10,
          },
        },
      };
    }
    return config;
  },
  // Enable compression and optimizations
  compress: true,
  generateEtags: true,
  poweredByHeader: false,
  reactStrictMode: true,
  swcMinify: true,
  // Output optimizations
  output: 'standalone',
  // Reduce bundle size
  modularizeImports: {
    'lucide-react': {
      transform: 'lucide-react/dist/esm/icons/{{member}}',
    },
  },
}

module.exports = withBundleAnalyzer(nextConfig)