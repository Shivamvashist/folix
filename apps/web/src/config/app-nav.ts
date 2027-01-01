import { ChartNoAxesColumn, LayoutGrid, type LucideIcon, Mail, ShieldAlert, SwatchBook } from 'lucide-react';
import type { Route } from 'next';

import { ROUTES } from '@/config/routes';

/** The pages of the signed-in app, in one place: the sidebar, the phone's tab bar and the top bar read it. */
export type NavItem = {
  id: 'portfolios' | 'dashboard' | 'messages' | 'templates' | 'moderation';
  href: Route;
  label: string;
  icon: LucideIcon;
  /** Addresses that belong to this item, besides its own and what is below it. */
  alsoAt?: readonly string[];
};

export const APP_NAV: readonly NavItem[] = [
  {
    id: 'portfolios',
    href: ROUTES.appHome,
    label: 'Portfolios',
    icon: LayoutGrid,
    alsoAt: ['/app/portfolios', ROUTES.newPortfolio],
  },
  { id: 'dashboard', href: ROUTES.dashboard, label: 'Dashboard', icon: ChartNoAxesColumn },
  { id: 'messages', href: ROUTES.messages, label: 'Messages', icon: Mail },
  { id: 'templates', href: ROUTES.templates, label: 'Templates', icon: SwatchBook },
];

/** Only in the sidebar of admins. */
export const ADMIN_NAV: NavItem = {
  id: 'moderation',
  href: ROUTES.moderation,
  label: 'Moderation',
  icon: ShieldAlert,
};

const isAtOrBelow = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export function isNavItemActive({ href, alsoAt = [] }: NavItem, pathname: string): boolean {
  // Every page of the app is below `/app`, so home counts only as itself.
  const isOwn = href === ROUTES.appHome ? pathname === href : isAtOrBelow(pathname, href);
  return isOwn || alsoAt.some((base) => isAtOrBelow(pathname, base));
}

export type Crumb = { label: string; href?: Route };

const NEW_PORTFOLIO: Crumb = { label: 'New portfolio', href: ROUTES.newPortfolio };

/** What a page below a menu item is called. The first match counts, so the longer addresses come first. */
const BELOW: readonly { base: string; crumbs: readonly Crumb[] }[] = [
  { base: ROUTES.cvUpload, crumbs: [NEW_PORTFOLIO, { label: 'From a CV' }] },
  { base: ROUTES.quickForm, crumbs: [NEW_PORTFOLIO, { label: 'Questions' }] },
  { base: ROUTES.interview, crumbs: [NEW_PORTFOLIO, { label: 'Interview' }] },
  { base: ROUTES.importPortfolio, crumbs: [NEW_PORTFOLIO, { label: 'From a portfolio' }] },
  { base: ROUTES.newPortfolio, crumbs: [NEW_PORTFOLIO] },
  { base: '/app/portfolios', crumbs: [{ label: 'Portfolio' }] },
];

/** Where a page is, from its menu item down. The last one is the page itself and leads nowhere. */
export function getCrumbs(pathname: string): Crumb[] {
  if (isAtOrBelow(pathname, ROUTES.settings)) return [{ label: 'Settings' }];
  if (isAtOrBelow(pathname, ROUTES.premium)) return [{ label: 'Premium' }];
  const item = [...APP_NAV, ADMIN_NAV].find((candidate) => isNavItemActive(candidate, pathname));
  if (!item) return [];
  const below =
    BELOW.find(({ base }) => isAtOrBelow(pathname, base))?.crumbs ??
    (item.id === 'templates' && pathname !== item.href ? [{ label: 'Preview' }] : []);
  const crumbs: Crumb[] = [{ label: item.label, href: item.href }, ...below];
  return crumbs.map((crumb, index) => (index === crumbs.length - 1 ? { label: crumb.label } : crumb));
}
