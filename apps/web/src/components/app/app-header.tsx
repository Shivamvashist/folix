import Link from 'next/link';
import { Suspense } from 'react';

import { AppMenu } from '@/components/app/app-menu';
import { AppNav } from '@/components/app/app-nav';
import { SignOutButton } from '@/components/app/sign-out-button';
import { Logo } from '@/components/brand/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

type AppHeaderProps = {
  /** As wide as the window, for the editor. */
  isWide?: boolean;
};

/** The same floating pill as the marketing header, so the product feels like one place. */
export function AppHeader({ isWide = false }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={cn(
          'mx-auto flex h-14 w-full items-center justify-between gap-2 rounded-full border border-border/70 bg-background/75 pr-1.5 pl-5 shadow-soft backdrop-blur-xl',
          !isWide && 'max-w-6xl',
        )}
      >
        <Link
          href={ROUTES.appHome}
          aria-label="Folix, your portfolios"
          className="rounded-full py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Logo />
        </Link>

        {/* The active item depends on the URL, which is request data. On phones it is
            behind the menu button. */}
        <div className="hidden sm:block">
          <Suspense fallback={<div className="h-9 w-48" />}>
            <AppNav />
          </Suspense>
        </div>

        <div className="flex items-center">
          <div className="sm:hidden">
            <Suspense fallback={<div className="size-11" />}>
              <AppMenu />
            </Suspense>
          </div>
          <ThemeToggle />
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
