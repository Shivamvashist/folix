'use client';

import { useState } from 'react';

import { SettingSwitch } from '@/components/editor/setting-switch';
import { usePremium } from '@/components/premium/premium-provider';
import { PremiumTag } from '@/components/premium/premium-tag';
import { setHidesBadgeAction } from '@/server/portfolio/set-hides-badge.action';

type BadgeSettingProps = {
  portfolioId: string;
  /** What the owner chose. It counts only while a pass is running. */
  initialHidesBadge: boolean;
};

/** Whether "Made with Folix" stands under the public page. Leaving it out needs a pass. */
export function BadgeSetting({ portfolioId, initialHidesBadge }: BadgeSettingProps) {
  const { isPremium, ask } = usePremium();
  const [hides, setHides] = useState(initialHidesBadge);
  const isShown = !(hides && isPremium);
  return (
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
  );
}
