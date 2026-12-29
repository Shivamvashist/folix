'use client';

import type { TemplateId } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';

import { getPortfolioEditorRoute } from '@/config/routes';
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
 * Creates a portfolio at the end of an intake path and opens it in the editor. Shared by every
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
  const nextId = useRef<string | null>(null);
  const isMade = useRef(false);
  const leave = useRef(onLeave);
  const mutation = useMutation({
    mutationKey: ['portfolio', 'create'],
    mutationFn: async (input: TInput) => {
      nextId.current ??= createId();
      const result = await action({ ...input, portfolioId: nextId.current });
      if (!result.ok) throw new ActionFailure(result.error.message);
      return result.data;
    },
    retry: retryUnlessActionFailure,
    onSuccess: ({ portfolioId }) => {
      nextId.current = null;
      isMade.current = true;
      onCreated();
      // Replaces this screen, so Back does not lead to a finished form that would build it again.
      router.replace(getPortfolioEditorRoute(portfolioId));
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
