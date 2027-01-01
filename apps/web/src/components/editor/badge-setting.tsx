'use client';

import { useState } from 'react';

import { SettingSwitch } from '@/components/editor/setting-switch';
import { usePremium } from '@/components/premium/premium-provider';
import { PremiumTag } from '@/components/premium/premium-tag';
import { IS_PREMIUM_ON } from '@/config/premium';
import { setHidesBadgeAction } from '@/server/portfolio/set-hides-badge.action';

type BadgeSettingProps = {
  portfolioId: string;
  /** What the owner chose. It counts only while a pass is running. */
  initialHidesBadge: boolean;
  className?: string;
};

/** Whether "Made with Folix" stands under the public page. Leaving it out needs a pass. */
export function BadgeSetting({ portfolioId, initialHidesBadge, className }: BadgeSettingProps) {
  const { isPremium, ask } = usePremium();
  const [hides, setHides] = useState(initialHidesBadge);
  const isShown = !(hides && isPremium);
  if (!IS_PREMIUM_ON && !isPremium) return null;
  return (
    <div className={className}>
      <SettingSwitch
        label={
          <span className="flex flex-wrap items-center gap-2">
            Show “Made with Folix”
            {isPremium ? null : <PremiumTag />}
          </span>
        }
        hint={
          isShown
            ? 'A small line under your page. A pass can leave it out.'
            : 'Nothing under your page but the way to report it.'
        }
        isOn={isShown}
        canChange={() => {
          if (!isPremium) ask({ feature: 'badge', place: 'publish' });
          return isPremium;
        }}
        onChange={(shown) => setHides(!shown)}
        save={(shown) => setHidesBadgeAction({ portfolioId, hidesBadge: !shown })}
      />
    </div>
  );
}
