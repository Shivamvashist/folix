import { MAX_PORTFOLIOS_PER_USER } from '@folix/schema';
import { ArrowUpRight, FileUp, type LucideIcon, MessagesSquare, PencilLine } from 'lucide-react';
import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';

import { ImportOffer } from '@/components/intake/import/import-offer';
import { LimitReached } from '@/components/intake/limit-reached';
import { Highlight } from '@/components/shared/marks';
import { PageHeader } from '@/components/shared/page-header';
import { Reveal } from '@/components/shared/reveal';
import { getImportRoute, ROUTES } from '@/config/routes';
import { parseTemplateParam, TEMPLATE_PARAM, withTemplateParam } from '@/lib/template-param';
import { cn } from '@/lib/utils';
import { requireUser } from '@/server/auth/session';
import { listMyImportSources } from '@/server/intake/import-data';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';

export const metadata: Metadata = { title: 'New portfolio' };

type IntakePath = {
  href: Route;
  icon: LucideIcon;
  name: string;
  time: string;
  description: string;
  badge?: string;
  isFeatured?: boolean;
};

const PATHS: readonly IntakePath[] = [
  {
    href: ROUTES.quickForm,
    icon: PencilLine,
    name: 'Quick form',
    time: 'About 5 minutes',
    description: 'A short conversation, one question at a time. Watch your page take shape as you answer.',
    isFeatured: true,
  },
  {
    href: ROUTES.cvUpload,
    icon: FileUp,
    name: 'CV upload',
    time: 'About 2 minutes',
    description: 'Drop in a PDF or Word file. We pick out your details and ask only for what is missing.',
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
  const [portfolios, importSources, params] = await Promise.all([
    listMyPortfolios(),
    listMyImportSources(),
    searchParams,
  ]);
  if (portfolios.length >= MAX_PORTFOLIOS_PER_USER) return <LimitReached />;
  // A template picked in the gallery travels on to whichever path is chosen.
  const templateId = parseTemplateParam(params[TEMPLATE_PARAM]);

  return (
    <>
      <PageHeader
        eyebrow="New portfolio"
        title={
          <>
            How do you want to <Highlight>start?</Highlight>
          </>
        }
        description="Every path ends in the same place: a designed portfolio you can edit and publish."
      />

      <ul className="mt-12 grid gap-4 md:grid-cols-3">
        {PATHS.map((path, index) => (
          <Reveal as="li" key={path.name} delay={index * 0.08} className="h-full">
            <Link
              href={withTemplateParam(path.href, templateId)}
              className={cn(
                'group relative flex h-full min-h-80 flex-col rounded-3xl p-7 transition-[transform,box-shadow] duration-300 outline-none hover:-translate-y-1.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50',
                path.isFeatured ? 'bg-brand text-brand-foreground' : 'border border-border bg-card',
              )}
            >
              <div className="flex items-start justify-between">
                <span
                  className={cn(
                    'flex size-12 items-center justify-center rounded-2xl',
                    path.isFeatured ? 'bg-brand-foreground text-brand' : 'bg-muted',
                  )}
                >
                  <path.icon aria-hidden="true" className="size-5" />
                </span>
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
              </div>
              <p className="mt-auto pt-10 font-display text-3xl font-semibold tracking-tight">{path.name}</p>
              <p
                className={cn(
                  'mt-3 leading-relaxed',
                  path.isFeatured ? 'opacity-80' : 'text-muted-foreground',
                )}
              >
                {path.description}
              </p>
              <p
                className={cn(
                  'mt-6 border-t pt-4 font-mono text-xs tracking-wide uppercase',
                  path.isFeatured ? 'border-current/15 opacity-70' : 'border-border text-muted-foreground',
                )}
              >
                {path.time}
              </p>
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
    </>
  );
}
