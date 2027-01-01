import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LimitReached } from '@/components/intake/limit-reached';
import { QuickForm } from '@/components/intake/quick-form';
import { ChoosableTemplates } from '@/components/templates/live-templates';
import { ROUTES } from '@/config/routes';
import { parseTemplateParam, TEMPLATE_PARAM } from '@/lib/template-param';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { requireUser } from '@/server/auth/session';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';

export const metadata: Metadata = { title: 'Quick form' };

export default function QuickFormPage({ searchParams }: PageProps<'/app/new/form'>) {
  return (
    <Suspense fallback={<div className="h-[28rem] animate-pulse rounded-3xl bg-muted" />}>
      <QuickFormLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function QuickFormLoader({ searchParams }: Pick<PageProps<'/app/new/form'>, 'searchParams'>) {
  // First and alone: it is the one check that knows which page to come back to.
  const user = await requireUser(ROUTES.quickForm);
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
      <QuickForm
        userId={user.id}
        accountName={user.name}
        accountEmail={user.email}
        initialTemplateId={parseTemplateParam(params[TEMPLATE_PARAM])}
        fontClassName={TEMPLATE_FONT_CLASS}
      />
    </ChoosableTemplates>
  );
}
