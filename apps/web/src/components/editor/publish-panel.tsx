'use client';

import { getSlugIssue, normalizeSlug, SLUG_HOLD_DAYS } from '@folix/schema';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, LoaderCircle, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useId, useState } from 'react';

import { SearchVisibility } from '@/components/editor/search-visibility';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getPublicPortfolioRoute, ROUTES } from '@/config/routes';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { SlugAvailability } from '@/lib/slug-availability';
import { SLUG_ISSUE_MESSAGES, suggestSlug } from '@/lib/slug-messages';
import { cn } from '@/lib/utils';
import { deletePortfolioAction } from '@/server/portfolio/delete-portfolio.action';
import { publishPortfolioAction } from '@/server/portfolio/publish-portfolio.action';
import { unpublishPortfolioAction } from '@/server/portfolio/unpublish-portfolio.action';

type PublishPanelProps = {
  portfolioId: string;
  initialSlug: string | null;
  isInitiallyPublished: boolean;
  isInitiallySearchHidden: boolean;
  /** Address changes the account has left in the current window. */
  initialChangesLeft: number;
  /** Used to suggest an address the first time. */
  ownerName: string;
  hasUnsavedChanges: boolean;
  /** Saves the draft now. Publishing waits for it, so what goes live is what is on screen. */
  onFlush: () => Promise<boolean>;
};

/** Thrown for a failure the person can act on, so a mutation's error carries a readable message. */
class ActionFailure extends Error {}

async function fetchSlugAvailability(slug: string, portfolioId: string): Promise<SlugAvailability> {
  const params = new URLSearchParams({ slug, portfolioId });
  const response = await fetch(`/api/slugs/availability?${params.toString()}`);
  if (!response.ok) throw new Error('Could not check that address.');
  return (await response.json()) as SlugAvailability;
}

export function PublishPanel({
  portfolioId,
  initialSlug,
  isInitiallyPublished,
  isInitiallySearchHidden,
  initialChangesLeft,
  ownerName,
  hasUnsavedChanges,
  onFlush,
}: PublishPanelProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const slugId = useId();
  const statusId = useId();
  const [slug, setSlug] = useState(() => initialSlug ?? suggestSlug(ownerName));
  const [liveSlug, setLiveSlug] = useState(isInitiallyPublished ? initialSlug : null);
  // The address this portfolio holds, published or not. Moving off it is a change.
  const [claimedSlug, setClaimedSlug] = useState(initialSlug);
  const [changesLeft, setChangesLeft] = useState(initialChangesLeft);
  const [notice, setNotice] = useState<string | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const normalized = normalizeSlug(slug);
  const issue = normalized === '' ? null : getSlugIssue(normalized);
  const debouncedSlug = useDebouncedValue(normalized, 350);

  // Live check: only for well-formed addresses, once typing pauses.
  const availability = useQuery({
    queryKey: ['slug-availability', portfolioId, debouncedSlug],
    queryFn: () => fetchSlugAvailability(debouncedSlug, portfolioId),
    enabled: debouncedSlug !== '' && getSlugIssue(debouncedSlug) === null,
    staleTime: 10_000,
  });
  const isChecking = normalized !== debouncedSlug || availability.isFetching;

  const publish = useMutation({
    mutationFn: async (address: string) => {
      const isSaved = await onFlush();
      if (!isSaved)
        throw new ActionFailure('Your latest changes could not be saved, so nothing was published.');
      const result = await publishPortfolioAction({ portfolioId, slug: address });
      if (!result.ok) throw new ActionFailure(result.error.message);
      return result.data;
    },
    // A failure the person can act on is not worth retrying.
    retry: (failureCount, error) => !(error instanceof ActionFailure) && failureCount < 1,
    onSuccess: (data) => {
      setSlug(data.slug);
      setLiveSlug(data.slug);
      setClaimedSlug(data.slug);
      setChangesLeft(data.changesLeft);
      setNotice('Published. Your page is live.');
      void queryClient.invalidateQueries({ queryKey: ['slug-availability', portfolioId] });
    },
  });

  const unpublish = useMutation({
    mutationFn: async () => {
      const result = await unpublishPortfolioAction({ portfolioId });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: (failureCount, error) => !(error instanceof ActionFailure) && failureCount < 1,
    onSuccess: () => {
      setLiveSlug(null);
      setNotice('Unpublished. Your page is no longer public.');
    },
  });

  const remove = useMutation({
    mutationFn: async () => {
      const result = await deletePortfolioAction({ portfolioId });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: (failureCount, error) => !(error instanceof ActionFailure) && failureCount < 1,
    onSuccess: () => {
      router.replace(ROUTES.appHome);
      router.refresh();
    },
  });

  const isBusy = publish.isPending || unpublish.isPending || remove.isPending;
  const failure = publish.error ?? unpublish.error ?? remove.error;
  const failureMessage = failure
    ? failure instanceof ActionFailure
      ? failure.message
      : 'Something went wrong. Check your connection and try again.'
    : null;

  function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;
    setNotice(null);
    unpublish.reset();
    if (normalized === '' || issue) return;
    publish.mutate(normalized);
  }

  const check = availability.data?.slug === normalized ? availability.data : null;
  const isTaken = check?.status === 'taken' || check?.status === 'held';
  const isChanging = claimedSlug !== null && normalized !== '' && !issue && normalized !== claimedSlug;
  const isOutOfChanges = isChanging && changesLeft <= 0;
  const status: { tone: 'good' | 'bad' | 'neutral'; text: string } | null = issue
    ? { tone: 'bad', text: SLUG_ISSUE_MESSAGES[issue] }
    : normalized === ''
      ? { tone: 'neutral', text: 'Choose an address for your portfolio.' }
      : isChecking
        ? { tone: 'neutral', text: 'Checking...' }
        : check
          ? {
              tone: isTaken || check.status === 'invalid' ? 'bad' : 'good',
              text: check.message,
            }
          : null;

  return (
    <SidebarGroup title="Publish">
      <form onSubmit={handlePublish} noValidate className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor={slugId}>Address</Label>
          <div className="flex items-center rounded-xl border border-input bg-card pl-3.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/40">
            <span aria-hidden="true" className="font-mono text-sm text-muted-foreground">
              folix/
            </span>
            <Input
              id={slugId}
              value={slug}
              onChange={(event) => {
                setSlug(event.target.value);
                publish.reset();
              }}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="your-name"
              aria-invalid={Boolean(issue) || isTaken || undefined}
              aria-describedby={statusId}
              className="border-0 bg-transparent pl-0.5 font-mono focus-visible:ring-0"
            />
            <span aria-hidden="true" className="flex w-9 shrink-0 justify-center">
              {issue || isTaken ? (
                <X className="size-4 text-destructive" />
              ) : isChecking && normalized !== '' ? (
                <LoaderCircle className="size-4 animate-spin text-muted-foreground" />
              ) : check ? (
                <Check className="size-4 text-success" />
              ) : null}
            </span>
          </div>
          <p
            id={statusId}
            role="status"
            className={cn(
              'min-h-5 text-sm',
              status?.tone === 'bad' && 'text-destructive',
              status?.tone === 'good' && 'text-success',
              status?.tone === 'neutral' && 'text-muted-foreground',
            )}
          >
            {status?.text}
          </p>
        </div>

        <Button
          type="submit"
          variant="brand"
          className="w-full"
          disabled={isBusy || Boolean(issue) || normalized === '' || isTaken || isOutOfChanges}
        >
          {publish.isPending
            ? 'Publishing...'
            : isChanging
              ? 'Change address and publish'
              : liveSlug
                ? 'Publish changes'
                : 'Publish'}
        </Button>
        {isChanging ? (
          <p className={cn('text-sm', isOutOfChanges ? 'text-destructive' : 'text-muted-foreground')}>
            {isOutOfChanges
              ? 'You have used your address changes for now. Keep your current address, or try again later.'
              : `folix/${claimedSlug} will redirect here for ${SLUG_HOLD_DAYS} days, and nobody else can take it. ${changesLeft} ${changesLeft === 1 ? 'change' : 'changes'} left for now.`}
          </p>
        ) : null}
      </form>

      {failureMessage ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {failureMessage}
        </p>
      ) : notice ? (
        <p role="status" className="mt-3 text-sm text-success">
          {notice}
        </p>
      ) : null}

      {liveSlug ? (
        <div className="mt-4 space-y-2 border-t border-border pt-4">
          <a
            href={getPublicPortfolioRoute(liveSlug)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-2 rounded-xl bg-muted px-3.5 py-2.5 font-mono text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            folix/{liveSlug}
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
          <p className="text-sm text-muted-foreground">
            {hasUnsavedChanges
              ? 'The live page shows your last published version.'
              : 'Edits stay in your draft until you publish again.'}
          </p>
          <Button variant="ghost" size="sm" disabled={isBusy} onClick={() => unpublish.mutate()}>
            {unpublish.isPending ? 'Unpublishing...' : 'Unpublish'}
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Nothing is public until you publish.</p>
      )}

      <SearchVisibility portfolioId={portfolioId} initialIsSearchHidden={isInitiallySearchHidden} />

      <div className="mt-4 border-t border-border pt-4">
        {isConfirmingDelete ? (
          <div className="space-y-3">
            <p className="text-sm">
              Delete this portfolio and take its page down? This cannot be undone. Its address stays on hold
              for {SLUG_HOLD_DAYS} days.
            </p>
            <div className="flex gap-2">
              <Button variant="destructive" size="sm" disabled={isBusy} onClick={() => remove.mutate()}>
                {remove.isPending ? 'Deleting...' : 'Yes, delete'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isBusy}
                onClick={() => setIsConfirmingDelete(false)}
              >
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive"
            onClick={() => setIsConfirmingDelete(true)}
          >
            Delete portfolio
          </Button>
        )}
      </div>
    </SidebarGroup>
  );
}
