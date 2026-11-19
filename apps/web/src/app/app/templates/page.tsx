import { MAX_PORTFOLIOS_PER_USER } from '@folix/schema';
import { TEMPLATE_LIST } from '@folix/templates';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { TemplateGallery } from '@/components/templates/template-gallery';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';

export const metadata: Metadata = { title: 'Templates' };

export default function TemplatesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Templates"
        title={
          <>
            Same words, <Highlight>different look.</Highlight>
          </>
        }
        description={`${TEMPLATE_LIST.length} templates, each shown with the same example content. Switch any time from the editor without losing a word.`}
      />
      <div className="mt-12">
        <Suspense fallback={<GallerySkeleton />}>
          <Gallery />
        </Suspense>
      </div>
    </>
  );
}

async function Gallery() {
  const portfolios = await listMyPortfolios();
  return (
    <TemplateGallery
      fontClassName={TEMPLATE_FONT_CLASS}
      canCreate={portfolios.length < MAX_PORTFOLIOS_PER_USER}
    />
  );
}

function GallerySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading templates" className="grid animate-pulse gap-6 lg:grid-cols-2">
      <div className="aspect-[4/3.6] rounded-[2rem] bg-muted" />
      <div className="aspect-[4/3.6] rounded-[2rem] bg-muted" />
    </div>
  );
}
