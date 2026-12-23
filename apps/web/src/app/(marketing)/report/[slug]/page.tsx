import { normalizeSlug, SLUG_PATTERN } from '@folix/schema';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { Container } from '@/components/layout/container';
import { QueryProvider } from '@/components/providers/query-provider';
import { ReportForm } from '@/components/public/report-form';

export const metadata: Metadata = {
  title: 'Report a page',
  robots: { index: false, follow: false },
};

export default function ReportPage({ params }: PageProps<'/report/[slug]'>) {
  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto max-w-xl">
        <p className="eyebrow">Report a page</p>
        <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight">Something wrong here?</h1>
        <p className="mt-5 text-lead text-muted-foreground">
          Tell us what is wrong with this page. We read every report. Nothing about you is stored.
        </p>
        <Suspense fallback={<div className="mt-10 h-96 animate-pulse rounded-3xl bg-muted" />}>
          <ReportFormForSlug params={params} />
        </Suspense>
      </div>
    </Container>
  );
}

async function ReportFormForSlug({ params }: Pick<PageProps<'/report/[slug]'>, 'params'>) {
  const slug = normalizeSlug(decodeURIComponent((await params).slug));
  if (!SLUG_PATTERN.test(slug)) notFound();
  return (
    <QueryProvider>
      <ReportForm slug={slug} />
    </QueryProvider>
  );
}
