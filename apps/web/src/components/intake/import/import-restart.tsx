'use client';

import { RotateCcw } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';

/** Puts the details back as they are on the source portfolio. Asks once, because edits are lost. */
export function ImportRestart({ onRestart }: { onRestart: () => void }) {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setIsAsking(true)} className="mt-4">
        <RotateCcw aria-hidden="true" />
        Undo all changes
      </Button>
    );
  }
  return (
    <div role="group" aria-label="Undo all changes" className="mt-4 flex flex-wrap items-center gap-2 pl-3.5">
      <p className="mr-2 text-sm">Put everything back as it was?</p>
      <Button size="sm" onClick={onRestart} autoFocus>
        Put it back
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setIsAsking(false)}>
        Keep my changes
      </Button>
    </div>
  );
}
