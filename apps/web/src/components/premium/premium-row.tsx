'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import { SIDEBAR_LABEL, SIDEBAR_ROW } from '@/components/app/sidebar-row';
import { usePremium } from '@/components/premium/premium-provider';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';
import { FOIL_HANDLERS } from '@/lib/foil-light';
import { notePremium } from '@/lib/note-premium';
import { getDaysLeft, isEndingSoon } from '@/lib/premium';
import { cn } from '@/lib/utils';

/**
 * The way to Premium at the foot of the sidebar: a small pass. Somebody with a running pass does not need
 * it, so it is gone then, and comes back in the last week to say so.
 */
export function PremiumRow() {
  const access = usePremium();
  const isHere = usePathname() === ROUTES.premium;
  const [now] = useState(Date.now);
  const daysLeft = getDaysLeft(access, now);
  if (!IS_PREMIUM_ON || (access.isPremium && !isEndingSoon(daysLeft))) return null;
  const label =
    daysLeft === null ? 'Premium' : daysLeft === 1 ? 'Your pass ends today' : `${daysLeft} days left`;

  return (
    <Link
      href={ROUTES.premium}
      aria-current={isHere ? 'page' : undefined}
      onClick={() => notePremium({ feature: null, place: 'sidebar', step: 'opened' })}
      {...FOIL_HANDLERS}
      className={cn(
        SIDEBAR_ROW,
        'foil-light mb-3 shrink-0 border border-border bg-card hover:border-foreground/30 rail:mx-auto rail:w-11',
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center">
        <span
          aria-hidden="true"
          className="foil h-5 w-3.5 rounded-[4px] ring-1 ring-foreground/15 transition-transform duration-300 group-hover/row:-rotate-12"
        />
      </span>
      <span className={SIDEBAR_LABEL}>{label}</span>
    </Link>
  );
}
