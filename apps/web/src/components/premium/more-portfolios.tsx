'use client';

import { PREMIUM_LIMITS } from '@folix/schema';

import { usePremium } from '@/components/premium/premium-provider';
import { PremiumScene } from '@/components/premium/premium-scene';
import { PremiumTag } from '@/components/premium/premium-tag';

/** In the place of the next portfolio, when the free ones are all there. A low band, or a tile in a row of three. */
export function MorePortfolios() {
  const { ask } = usePremium();
  return (
    <button
      type="button"
      onClick={() => ask({ feature: 'portfolios', place: 'home' })}
      className="flex h-full min-h-56 w-full flex-col overflow-hidden rounded-3xl border border-border bg-card text-left transition-shadow duration-300 outline-none hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50 sm:max-2xl:min-h-0 sm:max-2xl:flex-row 2xl:min-h-96"
    >
      <PremiumScene
        feature="portfolios"
        slug=""
        className="min-h-44 w-full flex-1 sm:max-2xl:min-h-40 sm:max-2xl:max-w-sm"
      />
      <span className="block p-5 sm:p-6 sm:max-2xl:flex-1 sm:max-2xl:self-center">
        <span className="flex flex-wrap items-center gap-2.5">
          <span className="font-display text-xl font-semibold tracking-tight">Room for more</span>
          <PremiumTag />
        </span>
        <span className="mt-1.5 block text-muted-foreground">
          A pass makes room for {PREMIUM_LIMITS.portfolios} portfolios, one for each kind of reader.
        </span>
      </span>
    </button>
  );
}
