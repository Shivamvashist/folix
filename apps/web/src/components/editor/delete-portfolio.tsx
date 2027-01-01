'use client';

import { SLUG_HOLD_DAYS } from '@folix/schema';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { APP_KEYS, type Overview } from '@/lib/app-data';
import { deletePortfolioAction } from '@/server/portfolio/delete-portfolio.action';

type DeletePortfolioProps = {
  portfolioId: string;
  /** While a publish or unpublish runs. */
  isDisabled: boolean;
};

/** Deletes the portfolio, after asking once more in place. */
export function DeletePortfolio({ portfolioId, isDisabled }: DeletePortfolioProps) {
  const router = useRouter();
  const client = useQueryClient();
  const [isConfirming, setIsConfirming] = useState(false);

  const remove = useMutation({
    mutationFn: async () => {
      const result = await deletePortfolioAction({ portfolioId });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    meta: { changes: ['overview', 'pulse'] },
    retry: retryUnlessActionFailure,
    onSuccess: () => {
      // Gone from the list they land on, without waiting for the server to say so.
      client.setQueryData<Overview>(
        APP_KEYS.overview,
        (now) => now && { ...now, portfolios: now.portfolios.filter(({ id }) => id !== portfolioId) },
      );
      router.replace(ROUTES.appHome);
      router.refresh();
    },
  });
  const failureMessage = toFailureMessage(remove.error);

  if (!isConfirming) {
    return (
      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setIsConfirming(true)}>
        Delete portfolio
      </Button>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm">
        Delete this portfolio and take its page down? This cannot be undone. Its address stays on hold for{' '}
        {SLUG_HOLD_DAYS} days.
      </p>
      <div className="flex gap-2">
        <Button
          variant="destructive"
          size="sm"
          disabled={isDisabled || remove.isPending || remove.isSuccess}
          onClick={() => remove.mutate()}
        >
          {remove.isPending || remove.isSuccess ? 'Deleting...' : 'Yes, delete'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={remove.isPending || remove.isSuccess}
          onClick={() => setIsConfirming(false)}
        >
          Keep it
        </Button>
      </div>
      {failureMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {failureMessage}
        </p>
      ) : null}
    </div>
  );
}
