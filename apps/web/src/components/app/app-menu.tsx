'use client';

import { Menu } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { AppNav } from '@/components/app/app-nav';

const MENU_ID = 'app-menu';

/**
 * The navigation on a phone, behind one button. A native popover: it closes on Escape and on a
 * tap outside without any code here, and it sits above everything on the page.
 */
export function AppMenu() {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (menu?.matches(':popover-open')) menu.hidePopover();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        popoverTarget={MENU_ID}
        aria-label="Menu"
        className="inline-flex size-11 items-center justify-center rounded-full transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Menu aria-hidden="true" className="size-[1.125rem]" />
      </button>
      <div
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        className="fixed inset-x-3 top-20 bottom-auto m-0 w-auto rounded-3xl border border-border bg-popover p-2 text-popover-foreground shadow-lift"
      >
        <AppNav isStacked />
      </div>
    </>
  );
}
