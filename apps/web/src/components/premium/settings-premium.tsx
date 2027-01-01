import { ArrowRight } from 'lucide-react';

import { PremiumLink } from '@/components/premium/premium-link';
import { formatDay } from '@/lib/format';
import type { Access } from '@/lib/premium';

/** How the account stands, on the settings page. */
export function SettingsPremium({ access }: { access: Access }) {
  const { isPremium, endsAt } = access;
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="font-medium">
          {isPremium && endsAt ? `Your pass runs until ${formatDay(endsAt)}` : 'You are on free'}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {isPremium
            ? 'It ends by itself. Your pages stay online.'
            : endsAt
              ? `Your last pass ended on ${formatDay(endsAt)}. Your pages are still online.`
              : 'Free has no end date. Premium adds to it when you need more.'}
        </p>
      </div>
      <PremiumLink place="settings">
        {isPremium ? 'See your pass' : 'See Premium'}
        <ArrowRight aria-hidden="true" />
      </PremiumLink>
    </div>
  );
}
