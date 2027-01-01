import { HELD_TEMPLATE_IDS, templateIdSchema } from '@folix/schema';
import { getTemplate } from '@folix/templates';
import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { LiveTemplates } from '@/components/templates/live-templates';
import { TemplatePreview } from '@/components/templates/template-preview';
import { ROUTES } from '@/config/routes';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';
import { listOffTemplateIds } from '@/server/templates/template-availability';

type PreviewPageProps = PageProps<'/app/templates/[templateId]'>;

export async function generateMetadata({ params }: PreviewPageProps): Promise<Metadata> {
  const parsed = templateIdSchema.safeParse((await params).templateId);
  const isKnown = parsed.success && !HELD_TEMPLATE_IDS.includes(parsed.data);
  return { title: isKnown ? `${getTemplate(parsed.data).name} template` : 'Template' };
}

export default function TemplatePreviewPage({ params }: PreviewPageProps) {
  return (
    <>
      <Link
        href={ROUTES.templates}
        className="mb-4 inline-flex items-center gap-2 rounded-full text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        All templates
      </Link>
      <Suspense fallback={<div className="h-[80vh] animate-pulse rounded-3xl bg-muted" />}>
        <Preview params={params} />
      </Suspense>
    </>
  );
}

async function Preview({ params }: Pick<PreviewPageProps, 'params'>) {
  const parsed = templateIdSchema.safeParse((await params).templateId);
  if (!parsed.success) notFound();
  const [portfolios, { limits }] = await Promise.all([listMyPortfolios(), getMyAccess()]);
  if ((await listOffTemplateIds()).includes(parsed.data)) notFound();
  return (
    <LiveTemplates>
      <TemplatePreview
        templateId={parsed.data}
        fontClassName={TEMPLATE_FONT_CLASS}
        canCreate={portfolios.length < limits.portfolios}
      />
    </LiveTemplates>
  );
}
