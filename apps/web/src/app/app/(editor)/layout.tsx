import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app/app-header';
import { QueryProvider } from '@/components/providers/query-provider';

/**
 * The editor uses the whole window, so the page being edited is as close to its real width as the
 * screen allows. The sides line up with the header.
 */
export default function EditorLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader isWide />
      <main id="main" className="flex-1 px-3 pt-4 pb-4 sm:px-5">
        <QueryProvider>{children}</QueryProvider>
      </main>
    </>
  );
}
