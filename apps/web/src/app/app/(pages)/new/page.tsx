import { ArrowUpRight, type LucideIcon, MessagesSquare, PencilLine } from 'lucide-react';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { StartWithCv } from '@/components/intake/cv/start-with-cv';
import { ImportOffer } from '@/components/intake/import/import-offer';
import { LimitReached } from '@/components/intake/limit-reached';
import { IconTile } from '@/components/shared/icon-tile';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { Reveal } from '@/components/shared/reveal';
import { getImportRoute, ROUTES } from '@/config/routes';
import { parseTemplateParam, TEMPLATE_PARAM, withTemplateParam } from '@/lib/template-param';
import { cn } from '@/lib/utils';
import { requireUser } from '@/server/auth/session';
import { listMyImportSources } from '@/server/intake/import-data';
import { READS_CV_WITH_GEMINI } from '@/server/legal';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';
import { getMyAccess } from '@/server/premium/access';

export const metadata: Metadata = { title: 'New portfolio' };

type IntakePath = {
  href: Route;
  icon: LucideIcon;
  name: string;
  time: string;
  description: string;
  badge?: string;
};

/** The other ways in, for who has no CV to hand. */
const PATHS: readonly IntakePath[] = [
  {
    href: ROUTES.quickForm,
    icon: PencilLine,
    name: 'Answer a few questions',
    time: 'About 5 minutes',
    description: 'One question at a time, and your page takes shape beside it as you answer.',
  },
  {
    href: ROUTES.interview,
    icon: MessagesSquare,
    name: 'AI interview',
    time: '8 to 12 questions',
    description: 'A chat that digs for outcomes and numbers, so your case studies come out specific.',
    badge: 'Soon',
  },
];

export default function NewPortfolioPage({ searchParams }: PageProps<'/app/new'>) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-muted" />}>
      <NewPortfolio searchParams={searchParams} />
    </Suspense>
  );
}

async function NewPortfolio({ searchParams }: Pick<PageProps<'/app/new'>, 'searchParams'>) {
  await requireUser(ROUTES.newPortfolio);
  const [portfolios, { isPremium, limits }, importSources, params] = await Promise.all([
    listMyPortfolios(),
    getMyAccess(),
    listMyImportSources(),
    searchParams,
  ]);
  if (portfolios.length >= limits.portfolios) {
    return <LimitReached isPremium={isPremium} limit={limits.portfolios} />;
  }
  // A template picked in the gallery travels on to whichever path is chosen.
  const templateId = parseTemplateParam(params[TEMPLATE_PARAM]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={
          <>
            How do you want to <Highlight>start?</Highlight>
          </>
        }
        description="Every path ends in the same place: a designed portfolio you can edit and publish."
      />

      <div className="mt-6">
        <StartWithCv templateId={templateId} readsWithGemini={READS_CV_WITH_GEMINI} />
      </div>

      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {PATHS.map((path, index) => (
          <Reveal as="li" key={path.name} delay={index * 0.08} className="h-full">
            <Link
              href={withTemplateParam(path.href, templateId)}
              className="group relative flex h-full flex-col rounded-3xl border border-border bg-card p-7 transition-[transform,box-shadow] duration-300 outline-none hover:-translate-y-1.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex items-start justify-between">
                <IconTile
                  icon={path.icon}
                  className={cn(!path.badge && 'group-hover:bg-brand group-hover:text-brand-foreground')}
                />
                {path.badge ? (
                  <span className="rounded-full border border-current/20 px-2.5 py-1 font-mono text-[0.65rem] tracking-wider uppercase opacity-70">
                    {path.badge}
                  </span>
                ) : (
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                )}
              </span>
              <span className="mt-8 font-display text-2xl font-semibold tracking-tight">{path.name}</span>
              <span className="mt-2 leading-relaxed text-muted-foreground">{path.description}</span>
              <span className="mt-auto pt-5 font-mono text-xs tracking-wide text-muted-foreground uppercase">
                {path.time}
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>

      {importSources.length > 0 ? (
        <ul className="mt-4 space-y-4" aria-label="Start from a portfolio you have">
          {importSources.map((source) => (
            <Reveal as="li" key={source.portfolioId} delay={PATHS.length * 0.08}>
              <ImportOffer
                source={source}
                href={withTemplateParam(getImportRoute(source.portfolioId), templateId)}
              />
            </Reveal>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
