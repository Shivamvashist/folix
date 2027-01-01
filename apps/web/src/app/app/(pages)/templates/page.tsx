import type { Metadata } from 'next';

import { SignedInOnly } from '@/components/app/signed-in-only';
import { AppDataBoundary } from '@/components/providers/app-data';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { TemplatesScreen } from '@/components/templates/templates-screen';
import { ROUTES } from '@/config/routes';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';

export const metadata: Metadata = { title: 'Templates' };

export default function TemplatesPage() {
  return (
    <>
      <SignedInOnly returnTo={ROUTES.templates} />
      <PageHeader
        title={
          <>
            Same words, <Highlight>different look.</Highlight>
          </>
        }
        description="Every template is live. Try your name, a colour and a font on all of them at once. Switch any time without losing a word."
      />
      <div className="mt-8">
        <AppDataBoundary fallback={<GallerySkeleton />}>
          <TemplatesScreen fontClassName={TEMPLATE_FONT_CLASS} />
        </AppDataBoundary>
      </div>
    </>
  );
}

function GallerySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading templates" className="animate-pulse space-y-10">
      <div className="h-96 rounded-[2rem] bg-muted md:h-80" />
      <div className="h-12 rounded-full bg-muted" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="aspect-[4/3.6] rounded-[2rem] bg-muted" />
        <div className="aspect-[4/3.6] rounded-[2rem] bg-muted" />
      </div>
    </div>
  );
}
