'use client';

import type { PremiumFeature, PremiumPlace } from '@folix/schema';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { buttonVariants } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { notePremium } from '@/lib/note-premium';

type PremiumLinkProps = {
  place: PremiumPlace;
  feature?: PremiumFeature;
  variant?: 'default' | 'outline';
  className?: string;
  children: ReactNode;
};

/** A button that leads to the Premium page, and notes where it was pressed. */
export function PremiumLink({ place, feature, variant = 'outline', className, children }: PremiumLinkProps) {
  return (
    <Link
      href={ROUTES.premium}
      onClick={() => notePremium({ feature: feature ?? null, place, step: 'opened' })}
      className={buttonVariants({ variant, className })}
    >
      {children}
    </Link>
  );
}
