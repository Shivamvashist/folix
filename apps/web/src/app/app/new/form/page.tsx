import { MAX_PORTFOLIOS_PER_USER } from '@folix/schema';
import type { Metadata } from 'next';
import { Suspense } from 'react';

import { LimitReached } from '@/components/intake/limit-reached';
import { QuickForm } from '@/components/intake/quick-form';
import { parseTemplateParam, TEMPLATE_PARAM } from '@/lib/template-param';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { requireUser } from '@/server/auth/session';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';

export const metadata: Metadata = { title: 'Quick form' };

export default function QuickFormPage({ searchParams }: PageProps<'/app/new/form'>) {
  return (
    <Suspense fallback={<div className="h-[28rem] animate-pulse rounded-3xl bg-muted" />}>
      <QuickFormLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function QuickFormLoader({ searchParams }: Pick<PageProps<'/app/new/form'>, 'searchParams'>) {
  const [user, portfolios, params] = await Promise.all([requireUser(), listMyPortfolios(), searchParams]);
  if (portfolios.length >= MAX_PORTFOLIOS_PER_USER) return <LimitReached />;
  return (
    <QuickForm
      userId={user.id}
      accountName={user.name}
      accountEmail={user.email}
      initialTemplateId={parseTemplateParam(params[TEMPLATE_PARAM])}
      fontClassName={TEMPLATE_FONT_CLASS}
    />
  );
}
