import { MAX_PORTFOLIOS_PER_USER } from '@folix/schema';

import { LinkButton } from '@/components/shared/link-button';
import { Panel } from '@/components/shared/panel';
import { ROUTES } from '@/config/routes';

/** Shown instead of an intake flow when the account already has the maximum number of portfolios. */
export function LimitReached() {
  return (
    <Panel tone="dashed" className="mx-auto max-w-xl text-center">
      <p className="font-display text-2xl font-semibold tracking-tight">Both portfolio slots are in use</p>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        You can have {MAX_PORTFOLIOS_PER_USER} portfolios. Delete one from its editor to start another.
      </p>
      <LinkButton href={ROUTES.appHome} className="mt-6">
        Back to your portfolios
      </LinkButton>
    </Panel>
  );
}
