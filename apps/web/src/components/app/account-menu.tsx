'use client';

import { ChevronsUpDown, House, type LucideIcon, Play, Settings, ShieldAlert, Ticket } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef } from 'react';

import { SIDEBAR_LABEL, SIDEBAR_ROW } from '@/components/app/sidebar-row';
import { SignOutItem } from '@/components/app/sign-out-item';
import { ThemeSwitch } from '@/components/app/theme-switch';
import { UserAvatar } from '@/components/app/user-avatar';
import { IS_PREMIUM_ON } from '@/config/premium';
import { ROUTES } from '@/config/routes';
import { rememberSignedIn } from '@/lib/before-paint';
import { notePremium } from '@/lib/note-premium';
import { cn } from '@/lib/utils';

type AccountMenuProps = {
  name: string;
  email: string;
  isAdmin: boolean;
  /** `sidebar`: a tile at its foot, the menu opens upwards. `bar`: a round button in the top bar. */
  place: 'sidebar' | 'bar';
};

type MenuLink = { href: Route; label: string; icon: LucideIcon };

const OWN_LINKS: readonly MenuLink[] = [
  ...(IS_PREMIUM_ON ? [{ href: ROUTES.premium, label: 'Premium', icon: Ticket }] : []),
  { href: ROUTES.settings, label: 'Settings', icon: Settings },
];
const LINKS: readonly MenuLink[] = [
  { href: ROUTES.howItWorks, label: 'See how it works', icon: Play },
  { href: ROUTES.home, label: 'Folix home page', icon: House },
];
const ADMIN_LINK: MenuLink = { href: ROUTES.moderation, label: 'Moderation', icon: ShieldAlert };

const ITEM =
  'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground';

/** Both buttons stay where they are while the page scrolls, so the menu needs no measuring. */
const PLACES = {
  sidebar: 'top-auto right-auto bottom-20 left-3 w-68 origin-bottom-left rail:bottom-3 rail:left-20',
  bar: 'top-15 right-3 bottom-auto left-auto w-72 origin-top-right sm:right-5',
} as const;

/**
 * Who is signed in, and what they can do about it. A native popover: it closes on Escape, on a tap
 * outside and when a page opens, and Tab goes from the button into the menu.
 */
export function AccountMenu({ name, email, isAdmin, place }: AccountMenuProps) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const shownName = name.trim() || email.split('@')[0] || 'You';

  const close = () => {
    if (menu.current?.matches(':popover-open')) menu.current.hidePopover();
  };
  useEffect(close, [pathname]);
  // This is only here for someone the server knows, so the landing page can offer the way back in.
  useEffect(rememberSignedIn, []);

  return (
    <>
      {place === 'sidebar' ? (
        <button
          type="button"
          popoverTarget={id}
          aria-label={`Your account, ${shownName}`}
          className={cn(SIDEBAR_ROW, 'h-14 hover:bg-accent')}
        >
          <UserAvatar name={shownName} />
          <span className={SIDEBAR_LABEL}>
            <span className="block truncate">{shownName}</span>
            <span className="block truncate text-xs font-normal text-muted-foreground rail:hidden">
              {email}
            </span>
          </span>
          <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rail:hidden" />
        </button>
      ) : (
        <button
          type="button"
          popoverTarget={id}
          aria-label={`Your account, ${shownName}`}
          className="flex size-11 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <UserAvatar name={shownName} className="transition-transform duration-200 hover:scale-105" />
        </button>
      )}

      <div
        ref={menu}
        id={id}
        popover="auto"
        role="group"
        aria-label="Your account"
        className={cn(
          'fixed m-0 max-w-[calc(100vw-1.5rem)] scale-95 rounded-2xl border border-border bg-popover p-1.5 text-popover-foreground opacity-0 shadow-lift transition-[opacity,scale,display,overlay] transition-discrete duration-150 open:scale-100 open:opacity-100 starting:open:scale-95 starting:open:opacity-0',
          PLACES[place],
        )}
      >
        <div className="flex items-center gap-3 px-3 pt-2 pb-3">
          <UserAvatar name={shownName} className="size-10" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{shownName}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>
        </div>
        <ul className="border-t border-border py-1.5">
          {[...OWN_LINKS, ...(isAdmin ? [ADMIN_LINK] : []), ...LINKS].map(({ href, label, icon: Icon }) => (
            <li key={href}>
              {/* The link to the page that is open changes no address, so it closes the menu itself. */}
              <Link
                href={href}
                onClick={() => {
                  if (href === ROUTES.premium) notePremium({ feature: null, place: 'menu', step: 'opened' });
                  close();
                }}
                className={ITEM}
              >
                <Icon aria-hidden="true" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        {/* From the tablet up it is in the sidebar. */}
        {place === 'bar' ? <ThemeSwitch className="mb-1.5 md:hidden" /> : null}
        <div className="border-t border-border pt-1.5">
          <SignOutItem className={ITEM} />
        </div>
      </div>
    </>
  );
}
