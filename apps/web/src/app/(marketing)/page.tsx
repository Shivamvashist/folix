import type { Metadata } from 'next';

import { Features } from '@/components/marketing/features';
import { FinalCta } from '@/components/marketing/final-cta';
import { Hero } from '@/components/marketing/hero';
import { IntakePaths } from '@/components/marketing/intake-paths';
import { Marquee } from '@/components/marketing/marquee';
import { Principles } from '@/components/marketing/principles';
import { ProcessStack } from '@/components/marketing/process-stack';
import { JsonLd } from '@/components/shared/json-ld';
import { ROUTES } from '@/config/routes';
import { SITE } from '@/config/site';
import { FEATURES, PROCESS } from '@/content/marketing';

export const metadata: Metadata = { alternates: { canonical: ROUTES.home } };

/** Structured data: what the site is, what the product is, and how it works. */
const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      description: SITE.description,
      inLanguage: 'en',
    },
    {
      '@type': 'Organization',
      '@id': `${SITE.url}/#organization`,
      name: SITE.name,
      url: SITE.url,
      logo: `${SITE.url}/icon-512.png`,
      founder: { '@type': 'Person', name: SITE.author },
    },
    {
      '@type': 'SoftwareApplication',
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: FEATURES.items.map((feature) => feature.name),
      publisher: { '@id': `${SITE.url}/#organization` },
    },
    {
      '@type': 'HowTo',
      name: `How ${SITE.name} builds a portfolio`,
      step: PROCESS.steps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.description,
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={STRUCTURED_DATA} />
      <Hero />
      <Marquee />
      <IntakePaths />
      <ProcessStack />
      <Features />
      <Principles />
      <FinalCta />
    </>
  );
}
