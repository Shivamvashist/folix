import { templateIdSchema } from '@folix/schema';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { PosterPage } from '@/components/lab/poster-page';
import { env } from '@/env';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';

export const metadata: Metadata = { title: 'Poster', robots: { index: false, follow: false } };

type PosterRouteProps = PageProps<'/lab/poster/[templateId]'>;

/** One template with the example content and nothing around it, for `tooling/posters` to photograph. */
export default function PosterRoute({ params }: PosterRouteProps) {
  if (env.NODE_ENV === 'production') notFound();
  return (
    <Suspense fallback={null}>
      <Poster params={params} />
    </Suspense>
  );
}

async function Poster({ params }: Pick<PosterRouteProps, 'params'>) {
  const parsed = templateIdSchema.safeParse((await params).templateId);
  if (!parsed.success) notFound();
  return (
    <main id="main" className={`grid flex-1 ${TEMPLATE_FONT_CLASS}`}>
      <PosterPage templateId={parsed.data} />
    </main>
  );
}
