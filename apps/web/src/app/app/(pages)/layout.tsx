import { type ReactNode, Suspense } from 'react';

import { UnreadBadge } from '@/components/app/account';
import { Sidebar } from '@/components/app/sidebar';
import { TabBar } from '@/components/app/tab-bar';
import { TopBar } from '@/components/app/top-bar';
import { QueryProvider } from '@/components/providers/query-provider';

/**
 * Every app page but the editor: the sidebar, a bar with where you are, and the page. On a phone the
 * sidebar is a tab bar at the bottom. `--bar` is the height of the top bar, for whatever sticks below it.
 */
export default function PagesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-1 [--bar:3.5rem]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main id="main" className="flex-1 overflow-x-clip pt-6 pb-28 sm:pt-8 md:pb-12">
          <div className="mx-auto w-full max-w-[96rem] px-4 sm:px-6 lg:px-8 2xl:px-10">
            {/* The query provider wraps page content only. Wrapping the navigation too (it reads the
                URL behind a Suspense boundary) made every /app page fail to hydrate and reload in a
                loop in development. */}
            <QueryProvider>{children}</QueryProvider>
          </div>
        </main>
      </div>
      <Suspense fallback={null}>
        <TabBar
          messagesBadge={
            <Suspense fallback={null}>
              <UnreadBadge className="absolute top-1 left-1/2 ml-2 ring-2 ring-background" />
            </Suspense>
          }
        />
      </Suspense>
    </div>
  );
}
