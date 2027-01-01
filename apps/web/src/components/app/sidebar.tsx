import { Plus } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

import { Account, AdminNav } from '@/components/app/account';
import { SidebarNav, SidebarNavList } from '@/components/app/sidebar-nav';
import { SIDEBAR_LABEL, SIDEBAR_ROW } from '@/components/app/sidebar-row';
import { ThemeSwitch } from '@/components/app/theme-switch';
import { UnreadBadge } from '@/components/app/unread-badge';
import { Logo, LogoMark } from '@/components/brand/logo';
import { PremiumRow } from '@/components/premium/premium-row';
import { AppDataBoundary } from '@/components/providers/app-data';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

/** Folded, a count sits on the corner of its icon. */
const RAIL_BADGE = 'rail:absolute rail:-top-0.5 rail:-right-1 rail:ring-2 rail:ring-sidebar';

/**
 * The side of the app from the tablet up: a way to start, the pages, and at the foot the theme and
 * the account. It folds to a strip of icons by hand, in the editor, and where the window is not
 * wide. All of that is CSS (the `rail` variant), so it is right in the first paint.
 */
export function Sidebar() {
  return (
    <aside
      aria-label="App"
      className="sticky top-0 z-40 hidden h-svh w-64 shrink-0 flex-col border-r border-border bg-sidebar p-3 transition-[width] duration-300 ease-out-expo md:flex rail:w-18"
    >
      <Link
        href={ROUTES.appHome}
        aria-label="Folix, your portfolios"
        className="flex h-10 shrink-0 items-center rounded-xl px-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rail:justify-center rail:px-0"
      >
        <Logo className="rail:hidden" />
        <LogoMark className="hidden size-7 rail:block" />
      </Link>

      <Link
        href={ROUTES.newPortfolio}
        className={cn(
          SIDEBAR_ROW,
          'mt-5 shrink-0 bg-foreground text-background hover:bg-foreground/85 rail:mx-auto rail:w-11',
        )}
      >
        <span className="flex size-8 shrink-0 items-center justify-center">
          <Plus aria-hidden="true" className="size-[1.125rem]" />
        </span>
        <span className={SIDEBAR_LABEL}>New portfolio</span>
      </Link>

      <nav aria-label="App" className="mt-5 flex-1">
        {/* Which row is marked depends on the address, which is not known in the static shell. */}
        <Suspense fallback={<SidebarNavList pathname={null} />}>
          <SidebarNav messagesBadge={<UnreadBadge className={cn('mr-1 rail:mr-0', RAIL_BADGE)} />} />
        </Suspense>
        <Suspense fallback={null}>
          <AdminNav badgeClassName={cn('mr-1 rail:mr-0', RAIL_BADGE)} />
        </Suspense>
      </nav>

      {/* Nothing until the account is known: somebody with a pass would see it come and go. */}
      <AppDataBoundary fallback={null}>
        <PremiumRow />
      </AppDataBoundary>
      <ThemeSwitch isFoldable className="shrink-0" />
      <div className="mt-2 h-14 shrink-0">
        <Suspense fallback={<AccountSkeleton />}>
          <Account place="sidebar" />
        </Suspense>
      </div>
    </aside>
  );
}

function AccountSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-14 animate-pulse items-center gap-3 px-2 rail:justify-center rail:px-0"
    >
      <span className="size-9 rounded-full bg-foreground/10" />
      <span className="h-3 w-24 rounded-full bg-foreground/10 rail:hidden" />
    </div>
  );
}
