'use client';

import { ArrowUpRight, Check, LoaderCircle } from 'lucide-react';

import { usePageAddress } from '@/components/address/own-address-context';
import { UnpublishedDot } from '@/components/shared/unpublished-dot';
import { Button, buttonVariants } from '@/components/ui/button';
import { IS_PREMIUM_ON } from '@/config/premium';
import type { LivePage, LiveStatus } from '@/hooks/use-live-page';
import { cn } from '@/lib/utils';

const WORDS: Record<LiveStatus, { title: string; hint: string }> = {
  current: { title: 'Your page is up to date', hint: 'Visitors see what you see.' },
  behind: { title: 'Edits not live yet', hint: 'Publish again to update it.' },
  waiting: { title: 'Edits not live yet', hint: 'They go live once you pause.' },
  updating: { title: 'Updating your page', hint: 'This takes a moment.' },
  failed: { title: 'Your page did not update', hint: 'Try again in a moment.' },
};

/**
 * Whether visitors see the latest, on every tab of the panel, with the key to put it right. It keeps its
 * height in every state but failure, so nothing moves under the pointer with the first edit.
 */
export function LiveNote({ page }: { page: LivePage }) {
  const { status, problem } = page;
  const address = usePageAddress(page.slug);
  const { title } = WORDS[status];
  const needsPass = IS_PREMIUM_ON ? 'This template needs a pass.' : 'This template is coming soon.';
  const hint = page.needsPass && status === 'behind' ? needsPass : WORDS[status].hint;
  const isBehind = status === 'behind' || status === 'waiting' || status === 'failed';

  return (
    <div
      data-status={status}
      className={cn(
        'flex min-h-15 items-center gap-3 rounded-3xl border border-border py-2 pr-2.5 pl-5 transition-colors',
        isBehind ? 'bg-brand-soft' : 'bg-card',
      )}
    >
      <span className="grid size-4 shrink-0 place-items-center">
        {status === 'current' ? (
          <Check aria-hidden="true" className="size-4 text-success" />
        ) : status === 'updating' ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <UnpublishedDot />
        )}
      </span>
      <div className="min-w-0 flex-1 leading-snug">
        <p className="text-sm font-medium">{title}</p>
        <p className={cn('text-xs', isBehind ? 'text-foreground/75' : 'text-muted-foreground')}>
          {page.canUpdate || !isBehind ? (problem ?? hint) : 'The Publish tab says why.'}
        </p>
      </div>
      {isBehind && page.canUpdate ? (
        <Button size="sm" onClick={page.update}>
          {status === 'failed' ? 'Try again' : 'Update'}
        </Button>
      ) : status === 'current' ? (
        <a
          href={address.href}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        >
          <ArrowUpRight aria-hidden="true" />
          <span className="sr-only">Open your live page</span>
        </a>
      ) : null}
    </div>
  );
}

/** The same as one key, for the bar above the page while the panel is hidden. */
export function LiveUpdateButton({ page, className }: { page: LivePage; className?: string }) {
  if (page.status === 'current' || !page.canUpdate) {
    return page.status === 'updating' ? (
      <span className={cn('flex items-center gap-2 text-sm', className)}>
        <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
        {WORDS.updating.title}
      </span>
    ) : null;
  }
  return (
    <button
      type="button"
      onClick={page.update}
      title={page.problem ?? WORDS[page.status].hint}
      className={cn(
        'h-9 items-center gap-2 rounded-full border border-border bg-brand-soft px-3.5 text-sm font-medium transition-colors outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <UnpublishedDot />
      Update live page
    </button>
  );
}

/** Says out loud what the note shows. Not every edit: only how an update went. */
export function LiveAnnouncer({ page }: { page: LivePage | null }) {
  const message =
    page?.status === 'failed'
      ? `${WORDS.failed.title}. ${page.problem ?? ''}`
      : page?.status === 'updating'
        ? WORDS.updating.title
        : page?.status === 'current'
          ? WORDS.current.title
          : '';
  return (
    <p role="status" className="sr-only">
      {message}
    </p>
  );
}
