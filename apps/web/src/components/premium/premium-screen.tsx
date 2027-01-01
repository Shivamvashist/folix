'use client';

import type { PassId } from '@folix/schema';

import { PassChooser } from '@/components/premium/pass-chooser';
import { PassTicket } from '@/components/premium/pass-ticket';
import { PremiumAnswers } from '@/components/premium/premium-answers';
import { PremiumFeatures } from '@/components/premium/premium-features';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight } from '@/components/shared/marks';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';
import { formatDay, formatLongDay } from '@/lib/format';
import { type Access, isEndingSoon } from '@/lib/premium';

type PremiumScreenProps = {
  /** The name on the ticket. */
  name: string;
  email: string;
  access: Access;
  /** Of the pass that is running, as the page was made. */
  daysLeft: number | null;
  /** The pass this account has asked for already. */
  wanted: PassId | null;
  /** The address of the first page, for the pictures. */
  slug: string;
};

/** What a pass is, what it opens, and the way to one. */
export function PremiumScreen({ name, email, access, daysLeft, wanted, slug }: PremiumScreenProps) {
  return (
    <div className="space-y-16 sm:space-y-20">
      {access.isPremium && access.endsAt ? (
        <section className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
          <div>
            <h1 className="font-display text-title font-semibold">
              It is all <Highlight>open.</Highlight>
            </h1>
            <p className="mt-4 max-w-md text-lead text-muted-foreground">
              Your pass runs until {formatDay(access.endsAt)}. It ends by itself, and your pages stay online.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              <LinkButton href={ROUTES.templates} size="lg">
                Try on a template
              </LinkButton>
              <LinkButton href={ROUTES.appHome} variant="outline" size="lg">
                Your portfolios
              </LinkButton>
            </div>
          </div>
          <PassTicket label="Open until" title={formatLongDay(access.endsAt)} name={name} />
        </section>
      ) : (
        <PassChooser name={name} email={email} wanted={wanted} hadPass={access.endsAt !== null} />
      )}
      {IS_PREMIUM_ON && access.endsAt && isEndingSoon(daysLeft) ? (
        <PassChooser name={name} email={email} wanted={null} hadPass runsUntil={access.endsAt} />
      ) : null}
      <PremiumFeatures slug={slug} />
      {/* They are about getting one. */}
      {IS_PREMIUM_ON ? <PremiumAnswers /> : null}
    </div>
  );
}
