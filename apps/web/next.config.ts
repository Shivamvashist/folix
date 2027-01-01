import type { NextConfig } from 'next';

// Validate environment variables at build and dev start, before anything else runs.
import { env } from './src/env';
import {
  getFramedPageHeaders,
  getSecurityHeaders,
  GUEST_TRANSPORT_HEADER,
  OWN_TRANSPORT_HEADER,
} from './src/config/security-headers';

const SECURITY = {
  isDevelopment: env.NODE_ENV === 'development',
  isHttps: env.NEXT_PUBLIC_APP_URL.startsWith('https:'),
};

/** Folix's own address, as the start of a pattern for the name a request came to. */
const OWN_HOST = [
  { type: 'host' as const, value: new URL(env.NEXT_PUBLIC_APP_URL).hostname.replaceAll('.', '\\.') },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  typedRoutes: true,
  // Development only. In its usual corner the badge covers the account at the foot of the sidebar.
  devIndicators: { position: 'bottom-right' },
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
    // Off for `next dev` too. It grew past 1 GB, broke once so that no page compiled, and on a hard
    // disk reading it back took minutes, where compiling from the start takes seconds.
    turbopackFileSystemCacheForDev: false,
  },
  async headers() {
    return [
      // Pictures that hardly ever change: keep them a day, and after that check in the background.
      ...['/avatars/:path*', '/images/:path*'].map((source) => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
      })),
      { source: '/(.*)', headers: getSecurityHeaders(SECURITY) },
      { source: '/(.*)', has: OWN_HOST, headers: [OWN_TRANSPORT_HEADER] },
      { source: '/(.*)', missing: OWN_HOST, headers: [GUEST_TRANSPORT_HEADER] },
      // The editor shows the owner's draft in a frame. Same site only, and only this page.
      { source: '/preview/:path*', headers: getFramedPageHeaders(SECURITY) },
    ];
  },
};

export default nextConfig;
