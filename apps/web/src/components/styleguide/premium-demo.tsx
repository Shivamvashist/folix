'use client';

import { PREMIUM_FEATURES } from '@folix/schema';
import { useState } from 'react';

import { PassTicket } from '@/components/premium/pass-ticket';
import { PremiumMark } from '@/components/premium/premium-mark';
import { PremiumScene } from '@/components/premium/premium-scene';
import { PremiumTag } from '@/components/premium/premium-tag';
import { Button } from '@/components/ui/button';

/** Everything with foil on it: the pass, the two small signs, and the picture of each feature. */
export function PremiumDemo() {
  const [isLong, setIsLong] = useState(true);
  const [isKept, setIsKept] = useState(false);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <PassTicket
          label="Good for"
          title={isLong ? '3 months' : '1 month'}
          name="Shivam"
          stamp={isKept ? 'Kept for you' : null}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => setIsLong((long) => !long)}>
            Another length
          </Button>
          <Button variant="outline" onClick={() => setIsKept((kept) => !kept)}>
            Stamp it
          </Button>
          <PremiumTag />
          <span className="inline-flex items-center gap-2 text-sm">
            90 days <PremiumMark />
          </span>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3">
        {PREMIUM_FEATURES.map((feature) => (
          <li key={feature}>
            <PremiumScene feature={feature} slug="shivam" className="h-36 rounded-2xl" />
            <p className="mt-2 font-mono text-xs text-muted-foreground">{feature}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
