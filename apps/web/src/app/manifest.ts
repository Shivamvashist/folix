import type { MetadataRoute } from 'next';

import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE.name,
    short_name: SITE.name,
    description: SITE.description,
    start_url: ROUTES.home,
    display: 'standalone',
    // The manifest cannot read CSS variables: these mirror --background in globals.css.
    /* eslint-disable no-restricted-syntax */
    background_color: '#f6f4ef',
    theme_color: '#1a1a17',
    /* eslint-enable no-restricted-syntax */
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
