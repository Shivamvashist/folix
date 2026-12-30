import Link from 'next/link';
import { Suspense } from 'react';

import { Account } from '@/components/app/account';
import { Crumbs } from '@/components/app/crumbs';
import { SidebarToggle } from '@/components/app/sidebar-toggle';
import { Logo } from '@/components/brand/logo';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

/** Over every page of the app: where it is, and the account. On a phone, where there is no sidebar, the logo. */
export function TopBar({ className }: { className?: string }) {
  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-(--bar) items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8',
        // Over the dark inside of the machine a see-through bar turns grey.
        'in-[body:has([data-machine-inside])]:bg-background',
        className,
      )}
    >
      <Link
        href={ROUTES.appHome}
        aria-label="Folix, your portfolios"
        className="rounded-full py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
      >
        <Logo />
      </Link>
      <SidebarToggle />
      <div className="hidden min-w-0 md:block">
        <Suspense fallback={null}>
          <Crumbs />
        </Suspense>
      </div>
      <div className="-mr-1 ml-auto flex size-11 shrink-0 items-center justify-center">
        <Suspense
          fallback={<span aria-hidden="true" className="size-9 animate-pulse rounded-full bg-muted" />}
        >
          <Account place="bar" />
        </Suspense>
      </div>
    </header>
  );
}
