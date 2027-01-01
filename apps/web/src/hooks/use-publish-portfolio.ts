'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { PublishStage } from '@/components/editor/publish-button';
import { getLiveMutationKey } from '@/hooks/use-live-page';
import { ActionFailure, retryUnlessActionFailure } from '@/lib/action-failure';
import { publishPortfolioAction, type PublishResult } from '@/server/portfolio/publish-portfolio.action';

/** Going live always takes at least this long, so it reads as something happening, not a flicker. */
const MIN_PUBLISH_MS = 1300;

/** How long the button says "It is live" before it rests. */
const DONE_MS = 2600;

type UsePublishOptions = {
  portfolioId: string;
  /** Saves the draft now and names the saved version, so what goes live is what is on screen. */
  onFlush: () => Promise<string | null>;
  onPublished: (result: PublishResult) => void;
};

/** Publishes the draft, and reports which part of the work is under way for the button to show. */
export function usePublishPortfolio({ portfolioId, onFlush, onPublished }: UsePublishOptions) {
  const [stage, setStage] = useState<PublishStage>('idle');

  const mutation = useMutation({
    mutationKey: [...getLiveMutationKey(portfolioId), 'publish'],
    // The dashboard lists the pages too, and says which are live.
    meta: { changes: ['overview', 'pulse'] },
    mutationFn: async (address: string) => {
      setStage('saving');
      const baseUpdatedAt = await onFlush();
      if (!baseUpdatedAt)
        throw new ActionFailure('Your latest changes could not be saved, so nothing was published.');
      setStage('publishing');
      const [result] = await Promise.all([
        publishPortfolioAction({ portfolioId, baseUpdatedAt, slug: address }),
        new Promise((resolve) => setTimeout(resolve, MIN_PUBLISH_MS)),
      ]);
      if (!result.ok) throw new ActionFailure(result.error.message, result.error.code);
      return result.data;
    },
    retry: retryUnlessActionFailure,
    onSuccess: (result) => {
      setStage('done');
      onPublished(result);
    },
    onError: () => setStage('failed'),
  });

  useEffect(() => {
    if (stage !== 'done') return;
    const timer = setTimeout(() => setStage('idle'), DONE_MS);
    return () => clearTimeout(timer);
  }, [stage]);

  return {
    stage,
    publish: mutation.mutate,
    isPending: mutation.isPending,
    error: mutation.error,
    reset: () => {
      mutation.reset();
      setStage((current) => (current === 'failed' ? 'idle' : current));
    },
  };
}
