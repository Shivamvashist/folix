'use client';

import type { TemplateId } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';

import { getPortfolioLaunchRoute } from '@/config/routes';
import { BUILD_MS } from '@/components/machine/build-sheet';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import type { ActionResult } from '@/lib/action-result';
import { createId } from '@/lib/create-id';

type UseCreatePortfolioInput = {
  /** The server action for this intake path. */
  action: (input: unknown) => Promise<ActionResult<{ portfolioId: string }>>;
  /** Clears what the flow saved in the browser. */
  onCreated: () => void;
  /** Empties the flow itself, once its portfolio is made and the screen is left. */
  onLeave: () => void;
};

/**
 * Creates a portfolio at the end of an intake path and opens the screen that gives it an address. Shared by every
 * path, so they all behave the same while creating and on failure.
 *
 * The new portfolio's id is made here and kept until one is created. If the reply gets lost and
 * the request is sent again, the server recognises it and does not create a second portfolio.
 */
export function useCreatePortfolio<TInput extends { templateId: TemplateId }>({
  action,
  onCreated,
  onLeave,
}: UseCreatePortfolioInput) {
  const router = useRouter();
  const isStill = useMediaQuery(REDUCED_MOTION);
  const nextId = useRef<string | null>(null);
  const isMade = useRef(false);
  const leave = useRef(onLeave);
  const mutation = useMutation({
    mutationKey: ['portfolio', 'create'],
    // The dashboard lists the pages too, and says which are live.
    meta: { changes: ['overview', 'pulse'] },
    mutationFn: async (input: TInput) => {
      nextId.current ??= createId();
      const made = action({ ...input, portfolioId: nextId.current }).then((result) => {
        if (!result.ok) throw new ActionFailure(result.error.message);
        return result.data;
      });
      // The page is seen being built, however fast it was made. What goes wrong is said at once.
      const [created] = await Promise.all([
        made,
        new Promise((resolve) => setTimeout(resolve, isStill ? 0 : BUILD_MS)),
      ]);
      return created;
    },
    retry: retryUnlessActionFailure,
    onSuccess: ({ portfolioId }) => {
      nextId.current = null;
      isMade.current = true;
      onCreated();
      // Replaces this screen, so Back does not lead to a finished form that would build it again.
      router.replace(getPortfolioLaunchRoute(portfolioId));
    },
  });

  useLayoutEffect(() => {
    leave.current = onLeave;
  });

  // Next keeps this screen alive after leaving it. Coming back must not find it still "Building",
  // or holding the answers of a portfolio that exists.
  const { reset } = mutation;
  useLayoutEffect(
    () => () => {
      reset();
      if (!isMade.current) return;
      isMade.current = false;
      leave.current();
    },
    [reset],
  );

  return {
    create: mutation.mutate,
    isCreating: mutation.isPending || mutation.isSuccess,
    errorMessage: toFailureMessage(mutation.error),
  };
}
