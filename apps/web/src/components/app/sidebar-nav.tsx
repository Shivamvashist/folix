'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { SIDEBAR_LABEL, SIDEBAR_ROW } from '@/components/app/sidebar-row';
import { ADMIN_NAV, APP_NAV, isNavItemActive, type NavItem } from '@/config/app-nav';
import { cn } from '@/lib/utils';

type SidebarNavProps = {
  /** Shown at the end of the row: how many messages wait. */
  messagesBadge?: ReactNode;
};

/** The app's pages. The current one is marked for sight and for screen readers. */
export function SidebarNav(props: SidebarNavProps) {
  return <SidebarNavList {...props} pathname={usePathname()} />;
}

/** The same rows with none marked, for the moment before the address is known. */
export function SidebarNavList({ messagesBadge, pathname }: SidebarNavProps & { pathname: string | null }) {
  return (
    <ul className="space-y-1">
      {APP_NAV.map((item) => (
        <li key={item.id}>
          <SidebarLink
            item={item}
            isActive={pathname !== null && isNavItemActive(item, pathname)}
            badge={item.id === 'messages' ? messagesBadge : undefined}
          />
        </li>
      ))}
    </ul>
  );
}

/** The one row only admins have. */
export function AdminNavLink({ badge }: { badge?: ReactNode }) {
  return <SidebarLink item={ADMIN_NAV} isActive={isNavItemActive(ADMIN_NAV, usePathname())} badge={badge} />;
}

function SidebarLink({ item, isActive, badge }: { item: NavItem; isActive: boolean; badge?: ReactNode }) {
  const { icon: Icon, href, label } = item;
  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={cn(
        SIDEBAR_ROW,
        isActive
          ? 'bg-card text-foreground shadow-soft rail:bg-transparent rail:shadow-none'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-300 rail:size-10 rail:rounded-xl',
          isActive && 'bg-brand text-brand-foreground',
        )}
      >
        <Icon aria-hidden="true" className="size-[1.125rem]" />
      </span>
      <span className={SIDEBAR_LABEL}>{label}</span>
      {badge}
    </Link>
  );
}
