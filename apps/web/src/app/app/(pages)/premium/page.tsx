import { findWantedPass } from '@folix/db';
import { PASS_IDS } from '@folix/schema';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { PremiumScreen } from '@/components/premium/premium-screen';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';
import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';
import { listMyPortfolios } from '@/server/portfolio/portfolio-data';
import { getAccess } from '@/server/premium/access';

export const metadata: Metadata = { title: 'Premium' };

export default function PremiumPage() {
  return (
    <Suspense fallback={<PremiumSkeleton />}>
      <Premium />
    </Suspense>
  );
}

async function Premium() {
  const user = await requireUser(ROUTES.premium);
  const [access, wanted, portfolios] = await Promise.all([
    getAccess(user.id),
    findWantedPass(db, user.id),
    listMyPortfolios(),
  ]);
  const { isPremium, endsAt, daysLeft } = access;
  // Switched off, it is only there for somebody whose pass is running.
  if (!IS_PREMIUM_ON && !isPremium) notFound();
  return (
    <PremiumScreen
      name={user.name.trim() || user.email.split('@')[0] || 'You'}
      email={user.email}
      access={{ isPremium, endsAt }}
      daysLeft={daysLeft}
      wanted={PASS_IDS.find((id) => id === wanted) ?? null}
      slug={portfolios.find((portfolio) => portfolio.slug)?.slug ?? 'your-name'}
    />
  );
}

/** The same places as the page, so nothing moves when it arrives. */
function PremiumSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Opening Premium"
      className="grid animate-pulse items-center gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]"
    >
      <div className="aspect-[2.05/1] rounded-3xl bg-muted lg:order-last" />
      <div>
        <div className="h-16 max-w-md rounded-2xl bg-muted" />
        <div className="mt-5 h-20 max-w-sm rounded-2xl bg-muted" />
        <div className="mt-8 h-11 w-52 rounded-full bg-muted" />
        <div className="mt-12 h-14 w-60 rounded-full bg-muted" />
      </div>
    </div>
  );
}
