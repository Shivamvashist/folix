import type { MetadataRoute } from 'next';

import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [ROUTES.appHome, '/api/', '/preview/', ROUTES.login, ROUTES.styleGuide],
      },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
