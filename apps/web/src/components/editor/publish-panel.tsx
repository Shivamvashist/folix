'use client';

import { SLUG_HOLD_DAYS } from '@folix/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { type FormEvent, use, useId, useRef, useState } from 'react';

import { AddressField, AddressIdeas, AddressMessage } from '@/components/editor/address-field';
import { BadgeSetting } from '@/components/editor/badge-setting';
import { AutoPublishSetting } from '@/components/editor/auto-publish-setting';
import { DeletePortfolio } from '@/components/editor/delete-portfolio';
import { EditorStoreContext, useEditorStore } from '@/components/editor/editor-context';
import { LivePageActions } from '@/components/editor/live-page-actions';
import { PublishButton } from '@/components/editor/publish-button';
import { SearchVisibility } from '@/components/editor/search-visibility';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { Label } from '@/components/ui/label';
import { getPublicPortfolioRoute } from '@/config/routes';
import { SITE } from '@/config/site';
import { getAvailabilityKey, useAddress } from '@/hooks/use-address';
import { getLiveMutationKey } from '@/hooks/use-live-page';
import { usePublishPortfolio } from '@/hooks/use-publish-portfolio';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { suggestOtherSlugs } from '@/lib/slug-messages';
import { cn } from '@/lib/utils';
import { unpublishPortfolioAction } from '@/server/portfolio/unpublish-portfolio.action';

type PublishPanelProps = {
  portfolioId: string;
  initialSlug: string | null;
  autoPublishes: boolean;
  onAutoPublishesChange: (autoPublishes: boolean) => void;
  /** The live page is being updated from elsewhere in the editor. */
  isUpdating: boolean;
  isInitiallySearchHidden: boolean;
  initialHidesBadge: boolean;
  /** Set while the template needs a pass that is not there: what to do in place of publishing. */
  onNeedsPass: (() => void) | null;
  /** Address changes the account has left in the current window. */
  initialChangesLeft: number;
  /** Another page of this owner is taken down, so nothing can be published. */
  isPublishingBlocked: boolean;
  /** What the address starts from: the one it has, or one to begin with. */
  suggestedSlug: string;
  hasUnsavedChanges: boolean;
  /** Saves the draft now. Resolves with the saved version, or null when it did not save. */
  onFlush: () => Promise<string | null>;
};

export function PublishPanel({
  portfolioId,
  initialSlug,
  autoPublishes,
  onAutoPublishesChange,
  isUpdating,
  isInitiallySearchHidden,
  initialHidesBadge,
  onNeedsPass,
  initialChangesLeft,
  isPublishingBlocked,
  suggestedSlug,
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
  const address = useAddress({ portfolioId, initial: suggestedSlug });
  const liveSlug = useEditorStore((state) => state.liveSlug);
  const liveDocument = useEditorStore((state) => state.liveDocument);
  const setLive = useEditorStore((state) => state.setLive);
  // The address this portfolio holds, published or not. Moving off it is a change.
  const [claimedSlug, setClaimedSlug] = useState(initialSlug);
  const [changesLeft, setChangesLeft] = useState(initialChangesLeft);
  const [notice, setNotice] = useState<string | null>(null);
  const sentDocument = useRef(document);

  const publish = usePublishPortfolio({
    portfolioId,
    onFlush: async () => {
      const version = await onFlush();
      // What is on screen as the save finishes is what the server copies.
      sentDocument.current = store.getState().document;
      return version;
    },
    onPublished: (result) => {
      address.setValue(result.slug);
      setClaimedSlug(result.slug);
      setChangesLeft(result.changesLeft);
      setLive(result.slug, sentDocument.current);
      setNotice('Published. Your page is live.');
      void queryClient.invalidateQueries({ queryKey: getAvailabilityKey(portfolioId) });
    },
  });

  const unpublish = useMutation({
    mutationKey: [...getLiveMutationKey(portfolioId), 'unpublish'],
    // The dashboard lists the pages too, and says which are live.
    meta: { changes: ['overview', 'pulse'] },
    mutationFn: async () => {
      const result = await unpublishPortfolioAction({ portfolioId });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
    onSuccess: () => {
      setLive(null, null);
      setNotice('Unpublished. Your page is no longer public.');
    },
  });

  const isBusy = publish.isPending || unpublish.isPending || isUpdating;
  const failureMessage = toFailureMessage(publish.error ?? unpublish.error);

  function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPublishingBlocked || isBusy || publish.stage === 'done' || isUpToDate) return;
    if (onNeedsPass) {
      onNeedsPass();
      return;
    }
    setNotice(null);
    unpublish.reset();
    if (address.slug === '' || address.isWrong) return;
    publish.publish(address.slug);
  }

  const isChanging = claimedSlug !== null && address.slug !== '' && address.slug !== claimedSlug;
  const isOutOfChanges = isChanging && changesLeft <= 0;
  const isUpToDate = liveSlug !== null && document === liveDocument && !isChanging;

  return (
    <SidebarGroup title="Publish">
      <form onSubmit={handlePublish} noValidate className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor={slugId}>Address</Label>
          <AddressField id={slugId} address={address} statusId={statusId} onEdit={publish.reset} />
          <AddressMessage id={statusId} status={address.status} />
          {address.isTaken ? (
            <AddressIdeas ideas={suggestOtherSlugs(address.slug)} onPick={address.setValue} />
          ) : null}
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
            isUpdating ||
            address.slug === '' ||
            address.isWrong ||
            isOutOfChanges
          }
        />
        {isPublishingBlocked ? (
          <p className="rounded-xl bg-destructive/10 px-3.5 py-3 text-sm leading-relaxed text-destructive">
            Your other page was taken down, so you cannot publish until that is sorted out. Open it to see why
            and what to do. Your draft here is safe.
          </p>
        ) : null}
        {isChanging && !address.isWrong ? (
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

      <div className="mt-4 border-t border-border pt-3">
        <AutoPublishSetting
          portfolioId={portfolioId}
          isOn={autoPublishes}
          onChange={onAutoPublishesChange}
          isLive={liveSlug !== null}
        />
      </div>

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
                : autoPublishes
                  ? 'Your latest edits go live once you pause.'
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

      <div className="mt-4 border-t border-border pt-3">
        <SearchVisibility portfolioId={portfolioId} initialIsSearchHidden={isInitiallySearchHidden} />
        <div className="mt-3">
          <BadgeSetting portfolioId={portfolioId} initialHidesBadge={initialHidesBadge} />
        </div>
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <DeletePortfolio portfolioId={portfolioId} isDisabled={isBusy} />
      </div>
    </SidebarGroup>
  );
}
