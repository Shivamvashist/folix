'use client';

import { useState } from 'react';

import { CopyButton } from '@/components/shared/copy-button';
import { Button } from '@/components/ui/button';

type LivePageActionsProps = {
  /** The full public address. */
  url: string;
  isBusy: boolean;
  isUnpublishing: boolean;
  onUnpublish: () => void;
};

/** What can be done with a page that is live: copy its link, or take it down after asking once. */
export function LivePageActions({ url, isBusy, isUnpublishing, onUnpublish }: LivePageActionsProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  if (isConfirming || isUnpublishing) {
    return (
      <div className="space-y-3 pt-1">
        <p className="text-sm">
          Take the page down? Visitors will see nothing at this address. Your draft and the address stay
          yours.
        </p>
        <div className="flex gap-2">
          <Button
            variant="destructive"
            size="sm"
            disabled={isBusy}
            onClick={() => {
              setIsConfirming(false);
              onUnpublish();
            }}
          >
            {isUnpublishing ? 'Unpublishing...' : 'Yes, unpublish'}
          </Button>
          <Button variant="ghost" size="sm" disabled={isBusy} onClick={() => setIsConfirming(false)}>
            Keep it
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-1">
      <CopyButton text={url} label="Copy link" />
      <Button variant="ghost" size="sm" disabled={isBusy} onClick={() => setIsConfirming(true)}>
        Unpublish
      </Button>
    </div>
  );
}
