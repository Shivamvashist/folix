import type { MetadataRoute } from 'next';

import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // The sign-in page is not listed: it says noindex itself, and Google has to read that.
        // `$` ends the match. Without it, `/app` would also block a portfolio at `/apple-dev`.
        disallow: [
          `${ROUTES.appHome}/`,
          ...[ROUTES.appHome, ROUTES.styleGuide].map((route) => `${route}$`),
          '/api/',
          '/preview/',
        ],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
