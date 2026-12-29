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
  // Native-style libraries that read files: load them from node_modules instead of bundling.
  serverExternalPackages: ['unpdf', 'mammoth'],
  // Workspace packages ship TypeScript source and are compiled by Next.
  transpilePackages: ['@folix/db', '@folix/schema', '@folix/ai', '@folix/templates'],
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  experimental: {
    // Off for `next build` only. It handed back the stylesheet of an earlier build: new classes, but
    // the old theme, so new fonts and animations were missing. Vercel keeps the cache between deploys.
    turbopackFileSystemCacheForBuild: false,
  },
  async headers() {
    return [
      // Pictures that hardly ever change: keep them a day, and after that check in the background.
      {
        source: '/avatars/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
      },
      { source: '/(.*)', headers: SECURITY_HEADERS },
      // The editor shows the owner's draft in a frame. Same site only, and only this page.
      { source: '/preview/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ];
  },
};

export default nextConfig;
