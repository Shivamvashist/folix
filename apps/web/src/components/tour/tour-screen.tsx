import { connection } from 'next/server';
import { Suspense } from 'react';

import { VisitBeacon } from '@/components/shared/visit-beacon';
import { TellOffTemplates, TemplatesProvider } from '@/components/templates/templates-context';
import { Tour } from '@/components/tour/tour';
import { TourOutro } from '@/components/tour/tour-outro';
import type { TourEnding } from '@/content/tour';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { listOffTemplateIds } from '@/server/templates/template-availability';

/** The whole tour. Public, and outside the marketing layout: it has a bar of its own and fills the window. */
export function TourScreen({ ending }: { ending: TourEnding }) {
  return (
    <TemplatesProvider>
      <Tour fontClassName={TEMPLATE_FONT_CLASS} ending={ending}>
        <TourOutro ending={ending} />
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
