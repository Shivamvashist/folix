'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { APP_NAV, isNavItemActive } from '@/config/app-nav';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

/**
 * The app's pages on a phone, in reach of a thumb. It leaves while a portfolio is being started:
 * those screens have their own bar at the bottom, and one thing to do.
 */
export function TabBar({ messagesBadge }: { messagesBadge?: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith(`${ROUTES.newPortfolio}/`)) return null;

  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 px-1.5">
        {APP_NAV.map((item) => {
          const isActive = isNavItemActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-[0.6875rem] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
                  isActive ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                <span
                  className={cn(
                    'relative flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-300',
                    isActive && 'bg-brand text-brand-foreground',
                  )}
                >
                  <Icon aria-hidden="true" className="size-[1.125rem]" />
                </span>
                {item.label}
                {item.id === 'messages' ? messagesBadge : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
