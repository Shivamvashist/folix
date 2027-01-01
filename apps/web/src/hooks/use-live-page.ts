'use client';

import { useIsMutating, useMutation } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useState } from 'react';
import { useStore } from 'zustand';

import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { getAutoPublishDelay } from '@/lib/auto-publish';
import { requestLiveUpdate } from '@/lib/request-live-update';
import type { EditorDocument, EditorStore } from '@/stores/editor-store';

/** How the live page stands against the draft. `waiting` goes live by itself. */
export type LiveStatus = 'current' | 'behind' | 'waiting' | 'updating' | 'failed';

export type LivePage = {
  slug: string;
  status: LiveStatus;
  /** Why the last update did not work. */
  problem: string | null;
  /** False while another page of this owner is taken down: nothing can go live. */
  canUpdate: boolean;
  /** It wears a premium template, and there is no pass. `update` then asks for one. */
  needsPass: boolean;
  update: () => void;
};

/** Everything that changes the live page shares the start of its key, so only one runs at a time. */
export function getLiveMutationKey(portfolioId: string): string[] {
  return ['portfolio', portfolioId, 'live'];
}

type UseLivePageOptions = {
  portfolioId: string;
  store: EditorStore;
  autoPublishes: boolean;
  /** False when the draft cannot be saved now: there is nothing to put live. */
  canSave: boolean;
  isPublishingBlocked: boolean;
  /** Set while the template needs a pass that is not there: what to do in place of going live. */
  onNeedsPass: (() => void) | null;
  /** Saves the draft now and names the saved version. Null when it did not save. */
  onFlush: () => Promise<string | null>;
};

type UpdateRequest = { isAutomatic: boolean };

/**
 * Keeps the live page in step with the draft: says when it is behind, updates it on request, and by
 * itself when its owner wants that. Null while the page is not public.
 */
export function useLivePage({
  portfolioId,
  store,
  autoPublishes,
  canSave,
  isPublishingBlocked,
  onNeedsPass,
  onFlush,
}: UseLivePageOptions): LivePage | null {
  const document = useStore(store, (state) => state.document);
  const liveSlug = useStore(store, (state) => state.liveSlug);
  const liveDocument = useStore(store, (state) => state.liveDocument);
  const isTyping = useStore(store, (state) => state.typingPath !== null);
  const [failedOn, setFailedOn] = useState<EditorDocument | null>(null);
  const isChanging = useIsMutating({ mutationKey: getLiveMutationKey(portfolioId) }) > 0;

  const { mutate, isPending, error } = useMutation({
    mutationKey: [...getLiveMutationKey(portfolioId), 'update'],
    // Offline it fails and says so, and does not wait in silence.
    networkMode: 'always',
    mutationFn: async ({ isAutomatic }: UpdateRequest) => {
      const baseUpdatedAt = await onFlush();
      if (!baseUpdatedAt) throw new Error('The draft could not be saved.');
      // What is on screen as the save finishes is what the server copies.
      const sent = store.getState().document;
      const { slug } = await requestLiveUpdate({ portfolioId, isAutomatic, baseUpdatedAt });
      return { slug, sent };
    },
    retry: retryUnlessActionFailure,
    onSuccess: ({ slug, sent }) => {
      setFailedOn(null);
      store.getState().setLive(slug, sent);
    },
    onError: () => setFailedOn(store.getState().document),
  });

  const isBehind = liveSlug !== null && document !== liveDocument;
  // The next edit may put it right, so a failure is only about the draft it happened with.
  const failure = error !== null && failedOn === document ? error : null;
  const isWaiting =
    autoPublishes &&
    isBehind &&
    canSave &&
    !isPublishingBlocked &&
    onNeedsPass === null &&
    !isChanging &&
    !(failure instanceof ActionFailure);
  const hasFailed = failure !== null;

  // Every edit starts the wait again.
  useEffect(() => {
    if (!isWaiting) return;
    const delay = getAutoPublishDelay({ isTyping, hasFailed });
    const timer = setTimeout(() => mutate({ isAutomatic: true }), delay);
    return () => clearTimeout(timer);
  }, [isWaiting, isTyping, hasFailed, document, mutate]);

  // Leaving is done too: for another page of the app, for another tab (often to look at the result),
  // or for good. The last cannot wait for an answer, so it only sends the request.
  const leave = useEffectEvent((way: 'page' | 'tab' | 'browser') => {
    if (!isWaiting) return;
    if (way === 'browser') {
      requestLiveUpdate({ portfolioId, isAutomatic: true }).catch(() => undefined);
    } else if (way === 'page' || !isTyping) {
      mutate({ isAutomatic: true });
    }
  });
  useEffect(() => {
    const handleVisibility = () => {
      if (window.document.visibilityState === 'hidden') leave('tab');
    };
    const handlePageHide = () => leave('browser');
    window.document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      leave('page');
    };
  }, []);

  if (liveSlug === null) return null;
  const status: LiveStatus = isPending
    ? 'updating'
    : !isBehind
      ? 'current'
      : failure
        ? 'failed'
        : isWaiting
          ? 'waiting'
          : 'behind';
  return {
    slug: liveSlug,
    status,
    problem: status === 'failed' ? toFailureMessage(failure) : null,
    canUpdate: !isPublishingBlocked && !isChanging,
    needsPass: onNeedsPass !== null,
    update: () => {
      if (onNeedsPass) onNeedsPass();
      else if (!isChanging && isBehind) mutate({ isAutomatic: false });
    },
  };
}
