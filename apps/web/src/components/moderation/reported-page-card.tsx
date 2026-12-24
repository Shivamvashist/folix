'use client';

import { ArrowUpRight } from 'lucide-react';
import { useState } from 'react';

import { ReasonPicker } from '@/components/moderation/reason-picker';
import { useModeration } from '@/components/moderation/use-moderation';
import { Panel } from '@/components/shared/panel';
import { Button } from '@/components/ui/button';
import { getPublicPortfolioRoute } from '@/config/routes';
import type { ReportedPage } from '@/lib/group-reports';
import { REPORT_REASON_LABELS } from '@/lib/report-reasons';

type ReportedPageCardProps = {
  page: ReportedPage;
  onDone: (message: string) => void;
};

const DATE_FORMAT = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** One reported page: what people said about it, and the two things to do about it. */
export function ReportedPageCard({ page, onDone }: ReportedPageCardProps) {
  const [isTakingDown, setIsTakingDown] = useState(false);
  const [reason, setReason] = useState(page.mainReason);
  const { run, isPending, failure } = useModeration((step) =>
    onDone(step.kind === 'takeDown' ? `${page.name} is offline.` : `Reports about ${page.name} are closed.`),
  );
  const total = page.reports.length;

  function takeDown() {
    run({ kind: 'takeDown', target: { portfolioId: page.portfolioId }, reason });
  }

  function dismiss() {
    run({ kind: 'dismiss', reportIds: page.reports.map((report) => report.id) });
  }

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-semibold tracking-tight wrap-anywhere">{page.name}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {total} {total === 1 ? 'report' : 'reports'}
            {page.isPublic ? null : '. The owner has taken this page offline.'}
          </p>
        </div>
        {page.slug && page.isPublic ? (
          <a
            href={getPublicPortfolioRoute(page.slug)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-muted px-4 font-mono text-xs wrap-anywhere transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            folix/{page.slug}
            <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : null}
      </div>

      <ul className="mt-6 divide-y divide-border border-y border-border">
        {page.reports.map((report) => (
          <li key={report.id} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
            <div>
              <p className="text-sm font-medium">{REPORT_REASON_LABELS[report.reason]}</p>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                <time dateTime={report.createdAt}>{DATE_FORMAT.format(new Date(report.createdAt))}</time>
                {report.reportedSlug === page.slug ? null : `, as folix/${report.reportedSlug}`}
              </p>
            </div>
            <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-line text-muted-foreground">
              {report.details || 'No details given.'}
            </p>
          </li>
        ))}
      </ul>

      {isTakingDown ? (
        <div className="mt-6 space-y-5">
          <ReasonPicker value={reason} onChange={setReason} />
          <p className="max-w-prose text-sm text-muted-foreground">
            The page goes offline at once and its reports are closed. The owner keeps their draft but cannot
            publish it until you allow it.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" disabled={isPending} onClick={takeDown}>
              {isPending ? 'Working...' : 'Yes, take it down'}
            </Button>
            <Button variant="ghost" disabled={isPending} onClick={() => setIsTakingDown(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap gap-2">
          <Button disabled={isPending} onClick={() => setIsTakingDown(true)}>
            Take down
          </Button>
          <Button variant="outline" disabled={isPending} onClick={dismiss}>
            {isPending ? 'Working...' : 'Nothing wrong'}
          </Button>
        </div>
      )}
      {failure ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {failure}
        </p>
      ) : null}
    </Panel>
  );
}
