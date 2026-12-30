import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';

import { VisitBeacon } from '@/components/shared/visit-beacon';
import { TellOffTemplates, TemplatesProvider } from '@/components/templates/templates-context';
import { Tour } from '@/components/tour/tour';
import { TourOutro } from '@/components/tour/tour-outro';
import { ROUTES } from '@/config/routes';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { listOffTemplateIds } from '@/server/templates/template-availability';

export const metadata: Metadata = {
  title: 'See how it works',
  description:
    'Watch Folix read an example CV, build a portfolio website out of it, and then look around the finished page.',
  alternates: { canonical: ROUTES.howItWorks },
};

/** Public, and outside the marketing layout: the tour has a bar of its own and fills the window. */
export default function HowItWorksPage() {
  return (
    <TemplatesProvider>
      <Tour fontClassName={TEMPLATE_FONT_CLASS}>
        <TourOutro />
      </Tour>
      <Suspense fallback={null}>
        <OffTemplates />
      </Suspense>
      <VisitBeacon area="tour" />
    </TemplatesProvider>
  );
}

/** The page is made once, at build time. Which templates are off follows with each visit. */
async function OffTemplates() {
  await connection();
  const off = await listOffTemplateIds().catch((error: unknown) => {
    // The tour works without the database. At worst it shows a template that is off.
    console.error('[tour] could not read which templates are off', error);
    return [];
  });
  return <TellOffTemplates off={off} />;
}
