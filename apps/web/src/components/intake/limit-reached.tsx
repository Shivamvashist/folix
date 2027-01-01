import { PREMIUM_LIMITS } from '@folix/schema';
import { ArrowRight } from 'lucide-react';

import { PremiumLink } from '@/components/premium/premium-link';
import { PremiumScene } from '@/components/premium/premium-scene';
import { LinkButton } from '@/components/shared/link-button';
import { Panel } from '@/components/shared/panel';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';

type LimitReachedProps = { isPremium: boolean; limit: number };

/** Shown instead of an intake flow when the account already has as many portfolios as it can have. */
export function LimitReached({ isPremium, limit }: LimitReachedProps) {
  if (isPremium || !IS_PREMIUM_ON) {
    return (
      <Panel tone="dashed" className="mx-auto max-w-xl text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight">All {limit} places are taken</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Delete a portfolio from its editor to start another.
        </p>
        <LinkButton href={ROUTES.appHome} className="mt-6">
          Back to your portfolios
        </LinkButton>
      </Panel>
    );
  }
  return (
    <div className="mx-auto max-w-2xl overflow-hidden rounded-[2rem] border border-border bg-card shadow-soft">
      <PremiumScene feature="portfolios" slug="" className="h-56 sm:h-72" />
      <span aria-hidden="true" className="foil foil-light block h-1.5" />
      <div className="p-6 sm:p-9">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Both your places are taken</h1>
        <p className="mt-3 max-w-lg leading-relaxed text-muted-foreground">
          Free has room for {limit} portfolios. A pass makes room for {PREMIUM_LIMITS.portfolios}, so each
          reader gets the version meant for them. Or delete one from its editor to start again.
        </p>
        <div className="mt-7 flex flex-wrap gap-2">
          <PremiumLink place="new" feature="portfolios" variant="default">
            See what Premium has
            <ArrowRight aria-hidden="true" />
          </PremiumLink>
          <LinkButton href={ROUTES.appHome} variant="outline">
            Back to your portfolios
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
