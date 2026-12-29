'use client';

import { getSlugIssue, normalizeSlug, SLUG_HOLD_DAYS } from '@folix/schema';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, LoaderCircle, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { type FormEvent, use, useId, useRef, useState } from 'react';

import { DeletePortfolio } from '@/components/editor/delete-portfolio';
import { EditorStoreContext, useEditorStore } from '@/components/editor/editor-context';
import { LivePageActions } from '@/components/editor/live-page-actions';
import { PublishButton } from '@/components/editor/publish-button';
import { SearchVisibility } from '@/components/editor/search-visibility';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { usePublishPortfolio } from '@/hooks/use-publish-portfolio';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import type { SlugAvailability } from '@/lib/slug-availability';
import { SLUG_ISSUE_MESSAGES, suggestSlug } from '@/lib/slug-messages';
import { cn } from '@/lib/utils';
import { unpublishPortfolioAction } from '@/server/portfolio/unpublish-portfolio.action';

type PublishPanelProps = {
  portfolioId: string;
  initialSlug: string | null;
  isInitiallyPublished: boolean;
  /** The live page matched the draft when the editor opened. */
  isInitiallyUpToDate: boolean;
  isInitiallySearchHidden: boolean;
  /** Address changes the account has left in the current window. */
  initialChangesLeft: number;
  /** Another page of this owner is taken down, so nothing can be published. */
  isPublishingBlocked: boolean;
  /** Used to suggest an address the first time. */
  ownerName: string;
  hasUnsavedChanges: boolean;
  /** Saves the draft now. Resolves with the saved version, or null when it did not save. */
  onFlush: () => Promise<string | null>;
};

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
  isInitiallyUpToDate,
  isInitiallySearchHidden,
  initialChangesLeft,
  isPublishingBlocked,
  ownerName,
  hasUnsavedChanges,
  onFlush,
}: PublishPanelProps) {
  const store = use(EditorStoreContext);
  if (!store) throw new Error('PublishPanel must be used inside the portfolio editor.');
  const document = useEditorStore((state) => state.document);
  const shouldReduceMotion = useReducedMotion();
  const queryClient = useQueryClient();
  const slugId = useId();
  const statusId = useId();
  const [slug, setSlug] = useState(() => initialSlug ?? suggestSlug(ownerName));
  const [liveSlug, setLiveSlug] = useState(isInitiallyPublished ? initialSlug : null);
  // The address this portfolio holds, published or not. Moving off it is a change.
  const [claimedSlug, setClaimedSlug] = useState(initialSlug);
  const [changesLeft, setChangesLeft] = useState(initialChangesLeft);
  const [notice, setNotice] = useState<string | null>(null);
  // The exact document that is live, when known. Undoing back to it counts as up to date again.
  const [liveDocument, setLiveDocument] = useState(isInitiallyUpToDate ? document : null);
  const sentDocument = useRef(document);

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

  const publish = usePublishPortfolio({
    portfolioId,
    onFlush: async () => {
      const version = await onFlush();
      // What is on screen as the save finishes is what the server copies.
      sentDocument.current = store.getState().document;
      return version;
    },
    onPublished: (result) => {
      setSlug(result.slug);
      setLiveSlug(result.slug);
      setClaimedSlug(result.slug);
      setChangesLeft(result.changesLeft);
      setLiveDocument(sentDocument.current);
      setNotice('Published. Your page is live.');
      void queryClient.invalidateQueries({ queryKey: ['slug-availability', portfolioId] });
    },
  });

  const unpublish = useMutation({
    mutationFn: async () => {
      const result = await unpublishPortfolioAction({ portfolioId });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
    onSuccess: () => {
      setLiveSlug(null);
      setLiveDocument(null);
      setNotice('Unpublished. Your page is no longer public.');
    },
  });

  const isBusy = publish.isPending || unpublish.isPending;
  const failureMessage = toFailureMessage(publish.error ?? unpublish.error);

  function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPublishingBlocked || isBusy || publish.stage === 'done' || isUpToDate) return;
    setNotice(null);
    unpublish.reset();
    if (normalized === '' || issue) return;
    publish.publish(normalized);
  }

  const check = availability.data?.slug === normalized ? availability.data : null;
  const isTaken = check?.status === 'taken' || check?.status === 'held';
  const isChanging = claimedSlug !== null && normalized !== '' && !issue && normalized !== claimedSlug;
  const isOutOfChanges = isChanging && changesLeft <= 0;
  const isUpToDate = liveSlug !== null && document === liveDocument && !isChanging;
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

        <PublishButton
          stage={publish.stage}
          label={
            isChanging
              ? 'Change address and publish'
              : isUpToDate
                ? 'Everything is live'
                : liveSlug
                  ? 'Publish changes'
                  : 'Publish'
          }
          isUpToDate={isUpToDate}
          isDisabled={
            isPublishingBlocked ||
            unpublish.isPending ||
            Boolean(issue) ||
            normalized === '' ||
            isTaken ||
            isOutOfChanges
          }
        />
        {isPublishingBlocked ? (
          <p className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm leading-relaxed text-destructive">
            Your other page was taken down, so you cannot publish until that is sorted out. Open it to see why
            and what to do. Your draft here is safe.
          </p>
        ) : null}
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
            className="relative flex items-center justify-between gap-2 overflow-hidden rounded-xl bg-muted px-3.5 py-2.5 font-mono text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {publish.stage === 'done' && !shouldReduceMotion ? (
              <motion.span
                aria-hidden="true"
                initial={{ scaleX: 0, opacity: 1 }}
                animate={{ scaleX: 1, opacity: [1, 1, 0] }}
                transition={{ duration: 1.8, delay: 0.35, scaleX: { duration: 0.6, delay: 0.35 } }}
                className="absolute inset-0 origin-left bg-brand-soft"
              />
            ) : null}
            <span className="relative">folix/{liveSlug}</span>
            <ArrowUpRight aria-hidden="true" className="relative size-4" />
          </a>
          <p className="text-sm text-muted-foreground">
            {isUpToDate
              ? 'Visitors see exactly what you see here.'
              : hasUnsavedChanges
                ? 'The live page shows your last published version.'
                : 'Edits stay in your draft until you publish again.'}
          </p>
          <LivePageActions
            url={`${SITE.url}${getPublicPortfolioRoute(liveSlug)}`}
            isBusy={isBusy}
            isUnpublishing={unpublish.isPending}
            onUnpublish={() => unpublish.mutate()}
          />
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Nothing is public until you publish.</p>
      )}

      <SearchVisibility portfolioId={portfolioId} initialIsSearchHidden={isInitiallySearchHidden} />

      <div className="mt-4 border-t border-border pt-4">
        <DeletePortfolio portfolioId={portfolioId} isDisabled={isBusy} />
      </div>
    </SidebarGroup>
  );
}
