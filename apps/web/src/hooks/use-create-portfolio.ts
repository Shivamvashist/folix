'use client';

import type { IntakeAnswers, TemplateId } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { getPortfolioEditorRoute } from '@/config/routes';
import { createFromAnswersAction } from '@/server/intake/create-from-answers.action';

/** A failure the person can act on, carrying the server's message. Never retried. */
export class CreatePortfolioFailure extends Error {}

type CreateInput = { answers: IntakeAnswers; templateId: TemplateId };

/**
 * Creates a portfolio from intake answers and opens it in the editor. Shared by every intake
 * path, so they all behave the same while creating and on failure.
 */
export function useCreatePortfolio({ onCreated }: { onCreated?: () => void } = {}) {
  const router = useRouter();
  const mutation = useMutation({
    mutationKey: ['portfolio', 'create-from-answers'],
    mutationFn: async (input: CreateInput) => {
      const result = await createFromAnswersAction(input);
      if (!result.ok) throw new CreatePortfolioFailure(result.error.message);
      return result.data;
    },
    retry: (failureCount, error) => !(error instanceof CreatePortfolioFailure) && failureCount < 1,
    onSuccess: ({ portfolioId }) => {
      onCreated?.();
      router.push(getPortfolioEditorRoute(portfolioId));
    },
  });

  const errorMessage = mutation.error
    ? mutation.error instanceof CreatePortfolioFailure
      ? mutation.error.message
      : 'Your portfolio could not be created. Check your connection and try again.'
    : null;

  return {
    create: mutation.mutate,
    isCreating: mutation.isPending || mutation.isSuccess,
    errorMessage,
    reset: mutation.reset,
  };
}
