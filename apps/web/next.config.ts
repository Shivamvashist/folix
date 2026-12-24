import type { NextConfig } from 'next';

// Validate environment variables at build and dev start, before anything else runs.
import './src/env';

const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Workspace packages ship TypeScript source and are compiled by Next.
  // Native-style libraries that read files: load them from node_modules instead of bundling.
  serverExternalPackages: ['unpdf', 'mammoth'],
  transpilePackages: ['@folix/db', '@folix/schema', '@folix/ai', '@folix/templates'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      { source: '/(.*)', headers: SECURITY_HEADERS },
      // The editor shows the owner's draft in a frame. Same site only, and only this page.
      { source: '/preview/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ];
  },
};

export default nextConfig;
