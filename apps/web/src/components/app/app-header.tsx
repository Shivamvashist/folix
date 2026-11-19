import { Settings } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';

import { AppNav } from '@/components/app/app-nav';
import { SignOutButton } from '@/components/app/sign-out-button';
import { Logo } from '@/components/brand/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { ROUTES } from '@/config/routes';

/** The same floating pill as the marketing header, so the product feels like one place. */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 rounded-full border border-border/70 bg-background/75 pr-1.5 pl-5 shadow-soft backdrop-blur-xl">
        <Link
          href={ROUTES.dashboard}
          aria-label="Folix dashboard"
          className="rounded-full py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </Link>

        {/* The active item depends on the URL, which is request data. Hidden on phones, where
            the logo leads to portfolios and the gear to settings. */}
        <div className="hidden sm:block">
          <Suspense fallback={<div className="h-9 w-48" />}>
            <AppNav />
          </Suspense>
        </div>

        <div className="flex items-center">
          <Link
            href={ROUTES.settings}
            aria-label="Settings"
            className="inline-flex size-11 items-center justify-center rounded-full transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 sm:hidden"
          >
            <Settings aria-hidden="true" className="size-[1.125rem]" />
          </Link>
          <ThemeToggle />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
