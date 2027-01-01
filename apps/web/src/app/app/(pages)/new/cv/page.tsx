import type { Metadata } from 'next';
import { Suspense } from 'react';

import { CvFlow } from '@/components/intake/cv/cv-flow';
import { CvLoading } from '@/components/intake/cv/cv-loading';
import { LimitReached } from '@/components/intake/limit-reached';
import { ChoosableTemplates } from '@/components/templates/live-templates';
import { ROUTES } from '@/config/routes';
import { parseTemplateParam, TEMPLATE_PARAM } from '@/lib/template-param';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { requireUser } from '@/server/auth/session';
import { READS_CV_WITH_GEMINI } from '@/server/legal';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';

export const metadata: Metadata = { title: 'CV upload' };

export default function CvUploadPage({ searchParams }: PageProps<'/app/new/cv'>) {
  return (
    <Suspense fallback={<CvLoading />}>
      <CvLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function CvLoader({ searchParams }: Pick<PageProps<'/app/new/cv'>, 'searchParams'>) {
  // First and alone: it is the one check that knows which page to come back to.
  const user = await requireUser(ROUTES.cvUpload);
  const [portfolios, { isPremium, limits }, params] = await Promise.all([
    listMyPortfolios(),
    getMyAccess(),
    searchParams,
  ]);
  if (portfolios.length >= limits.portfolios) {
    return <LimitReached isPremium={isPremium} limit={limits.portfolios} />;
  }
  return (
    <ChoosableTemplates>
      <CvFlow
        userId={user.id}
        initialTemplateId={parseTemplateParam(params[TEMPLATE_PARAM])}
        fontClassName={TEMPLATE_FONT_CLASS}
        readsWithGemini={READS_CV_WITH_GEMINI}
      />
    </ChoosableTemplates>
  );
}
