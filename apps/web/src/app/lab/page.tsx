import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LabBench } from '@/components/lab/lab-bench';
import { Container } from '@/components/layout/container';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { env } from '@/env';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';

export const metadata: Metadata = {
  title: 'Lab',
  robots: { index: false, follow: false },
};

/**
 * Micro interactions collected in one place, to play with while building. For the team, not
 * for users: nothing links here, and in production it answers 404. Add a piece when a template
 * brings a new one.
 */
export default function LabPage() {
  if (env.NODE_ENV === 'production') notFound();

  return (
    <main id="main" className="flex-1 py-12 sm:py-16">
      <Container className="space-y-12">
        <PageHeader
          eyebrow="Lab"
          title={
            <>
              Things that <Highlight>answer back.</Highlight>
            </>
          }
          description="Every small interactive piece, loose on the bench. Not part of the product: this page does not exist in production."
        />
        <LabBench fontClassName={TEMPLATE_FONT_CLASS} />
      </Container>
    </main>
  );
}
