import type { Metadata } from 'next';
import { Suspense } from 'react';

import { ImportFlow } from '@/components/intake/import/import-flow';
import { LimitReached } from '@/components/intake/limit-reached';
import { LinkButton } from '@/components/shared/link-button';
import { Panel } from '@/components/shared/panel';
import { ChoosableTemplates } from '@/components/templates/live-templates';
import { getImportRoute, ROUTES } from '@/config/routes';
import { TEMPLATE_FONT_CLASS } from '@/lib/template-fonts';
import { parseTemplateParam, TEMPLATE_PARAM, withTemplateParam } from '@/lib/template-param';
import { requireUser } from '@/server/auth/session';
import { findMyImportSource } from '@/server/intake/import-data';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';

export const metadata: Metadata = { title: 'Import your details' };

type ImportPageProps = PageProps<'/app/new/import/[portfolioId]'>;

export default function ImportPage({ params, searchParams }: ImportPageProps) {
  return (
    <Suspense fallback={<div className="h-[28rem] animate-pulse rounded-3xl bg-muted" />}>
      <ImportLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ImportLoader({ params, searchParams }: Pick<ImportPageProps, 'params' | 'searchParams'>) {
  const { portfolioId } = await params;
  // First and alone: it is the one check that knows which page to come back to.
  const user = await requireUser(getImportRoute(portfolioId));
  const [portfolios, { isPremium, limits }, search] = await Promise.all([
    listMyPortfolios(),
    getMyAccess(),
    searchParams,
  ]);
  if (portfolios.length >= limits.portfolios) {
    return <LimitReached isPremium={isPremium} limit={limits.portfolios} />;
  }

  const source = await findMyImportSource(portfolioId);
  const templateId = parseTemplateParam(search[TEMPLATE_PARAM]);
  const backHref = withTemplateParam(ROUTES.newPortfolio, templateId);
  if (!source) {
    return (
      <Panel tone="dashed" className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight">
          There is nothing to import here
        </h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          That portfolio was deleted, or has no details in it. You can still start a new one another way.
        </p>
        <LinkButton href={backHref} className="mt-6">
          See the ways to start
        </LinkButton>
      </Panel>
    );
  }

  return (
    <ChoosableTemplates>
      <ImportFlow
        key={portfolioId}
        userId={user.id}
        portfolioId={portfolioId}
        source={source}
        backHref={backHref}
        initialTemplateId={templateId}
        fontClassName={TEMPLATE_FONT_CLASS}
      />
    </ChoosableTemplates>
  );
}
