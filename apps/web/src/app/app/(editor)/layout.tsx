import type { ReactNode } from 'react';

import { Sidebar } from '@/components/app/sidebar';
import { TopBar } from '@/components/app/top-bar';
import { QueryProvider } from '@/components/providers/query-provider';

/**
 * The editor uses the whole window, so the page being edited is as close to its real width as the
 * screen allows: the sidebar stays folded, and there is a top bar only on a phone.
 */
export default function EditorLayout({ children }: { children: ReactNode }) {
  return (
    <div data-sidebar="rail" className="flex min-h-svh flex-1 [--bar:3.5rem] md:[--bar:0rem]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar className="md:hidden" />
        <main id="main" className="flex-1 px-3 pt-4 pb-4 sm:px-5">
          <QueryProvider>{children}</QueryProvider>
        </main>
      </div>
    </div>
  );
}
