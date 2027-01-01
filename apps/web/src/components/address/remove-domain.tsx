'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { useOwnAddress } from '@/components/address/own-address-context';
import { Button } from '@/components/ui/button';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { disconnectDomainAction } from '@/server/addresses/disconnect-domain.action';

type RemoveDomainProps = {
  hostname: string;
  /** Visitors use it, so it is asked for once more. */
  isLive: boolean;
  onRemoved?: () => void;
};

/** Takes the domain off the page. */
export function RemoveDomain({ hostname, isLive, onRemoved }: RemoveDomainProps) {
  const { portfolioId, setDomain } = useOwnAddress();
  const [isConfirming, setIsConfirming] = useState(false);
  const remove = useMutation({
    mutationFn: async () => {
      const result = await disconnectDomainAction({ portfolioId });
      if (!result.ok) throw new ActionFailure(result.error.message, result.error.code);
    },
    retry: retryUnlessActionFailure,
    onSuccess: () => {
      setDomain(null);
      onRemoved?.();
    },
  });
  const problem = toFailureMessage(remove.error);

  if (!isConfirming) {
    return (
      <Button
        variant="ghost"
        size="sm"
        disabled={remove.isPending}
        onClick={() => (isLive ? setIsConfirming(true) : remove.mutate())}
        className="text-muted-foreground"
      >
        {remove.isPending ? 'Removing...' : (problem ?? 'Remove domain')}
      </Button>
    );
  }
  return (
    <div className="space-y-3 pt-1">
      <p className="text-sm">
        Take {hostname} off this page? Visitors see nothing there any more. Your free address goes on working.
      </p>
      <div className="flex gap-2">
        <Button variant="destructive" size="sm" disabled={remove.isPending} onClick={() => remove.mutate()}>
          {remove.isPending ? 'Removing...' : 'Yes, take it off'}
        </Button>
        <Button variant="ghost" size="sm" disabled={remove.isPending} onClick={() => setIsConfirming(false)}>
          Keep it
        </Button>
      </div>
      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
