'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

const ITEMS: readonly { href: Route; label: string; isActive: (path: string) => boolean }[] = [
  {
    href: ROUTES.appHome,
    label: 'Portfolios',
    isActive: (path) =>
      path === ROUTES.appHome || path.startsWith('/app/portfolios') || path.startsWith('/app/new'),
  },
  { href: ROUTES.dashboard, label: 'Dashboard', isActive: (path) => path.startsWith(ROUTES.dashboard) },
  { href: ROUTES.templates, label: 'Templates', isActive: (path) => path.startsWith(ROUTES.templates) },
  {
    href: ROUTES.settings,
    label: 'Settings',
    isActive: (path) => path.startsWith(ROUTES.settings) || path.startsWith(ROUTES.moderation),
  },
];

/** The signed-in navigation. The current page is marked for sight and for screen readers. */
export function AppNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="App">
      <ul className="flex items-center gap-0.5">
        {ITEMS.map((item) => {
          const isActive = item.isActive(pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  isActive
                    ? 'bg-foreground text-background'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
