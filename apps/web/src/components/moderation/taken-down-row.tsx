'use client';

import { useModeration } from '@/components/moderation/use-moderation';
import { Button } from '@/components/ui/button';
import { getPublicPortfolioRoute } from '@/config/routes';
import { formatDay } from '@/lib/format';
import { REPORT_REASON_LABELS } from '@/lib/report-reasons';
import type { ModerationQueue } from '@/server/moderation/moderation-data';

type TakenDownRowProps = {
  page: ModerationQueue['takenDown'][number];
  onDone: (message: string) => void;
};

/** A page that is down, with the two ways back: it was a mistake, or the owner has fixed it. */
export function TakenDownRow({ page, onDone }: TakenDownRowProps) {
  const name = page.name?.trim() || 'Untitled portfolio';
  const { run, isPending, failure } = useModeration((step) =>
    onDone(
      step.kind === 'endTakedown' && step.outcome === 'live'
        ? `${name} is back online.`
        : `The owner of ${name} can publish again.`,
    ),
  );

  function end(outcome: 'live' | 'unpublished') {
    run({ kind: 'endTakedown', portfolioId: page.portfolioId, outcome });
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5">
      <div className="min-w-0">
        <p className="font-medium wrap-anywhere">{name}</p>
        <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
          {page.slug ? <span className="font-mono text-xs">folix/{page.slug}</span> : 'No address'}
          {page.reason ? `, ${REPORT_REASON_LABELS[page.reason].toLowerCase()}` : null}
          {page.takenDownAt ? (
            <>
              {', '}
              <time dateTime={page.takenDownAt}>{formatDay(page.takenDownAt)}</time>
            </>
          ) : null}
        </p>
        {page.otherLiveSlugs.length > 0 ? (
          <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
            Same owner, still online:{' '}
            {page.otherLiveSlugs.map((slug) => (
              <a
                key={slug}
                href={getPublicPortfolioRoute(slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="mr-2 inline-block py-1 font-mono text-xs text-foreground underline underline-offset-4"
              >
                folix/{slug}
              </a>
            ))}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={isPending} onClick={() => end('unpublished')}>
          Let them publish again
        </Button>
        {page.canGoLive ? (
          <Button variant="ghost" disabled={isPending} onClick={() => end('live')}>
            Put back online
          </Button>
        ) : null}
      </div>
      {failure ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {failure}
        </p>
      ) : null}
    </li>
  );
}
