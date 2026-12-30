'use client';

import { PanelLeft } from 'lucide-react';

import { toggleSidebar } from '@/lib/before-paint';

/** Folds the sidebar to its icons and back. Only where the window is wide enough for both. */
export function SidebarToggle() {
  return (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label="Fold or unfold the sidebar"
      title="Fold or unfold the sidebar"
      className="-ml-2 hidden size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 xl:flex"
    >
      <PanelLeft aria-hidden="true" className="size-[1.125rem]" />
    </button>
  );
}
