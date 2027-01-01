'use client';

import { getLimits } from '@folix/schema';

import { TemplateGallery } from '@/components/templates/template-gallery';
import { TemplatesProvider } from '@/components/templates/templates-context';
import { useOverview } from '@/hooks/use-app-data';

/** The gallery, for somebody who may or may not have room for another portfolio. */
export function TemplatesScreen({ fontClassName }: { fontClassName: string }) {
  const { portfolios, offTemplates, access } = useOverview();
  return (
    <TemplatesProvider off={offTemplates}>
      <TemplateGallery
        fontClassName={fontClassName}
        canCreate={portfolios.length < getLimits(access.isPremium).portfolios}
      />
    </TemplatesProvider>
  );
}
