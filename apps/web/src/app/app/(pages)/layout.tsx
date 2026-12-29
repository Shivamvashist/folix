import type { ReactNode } from 'react';

import { AppHeader } from '@/components/app/app-header';
import { Container } from '@/components/layout/container';
import { QueryProvider } from '@/components/providers/query-provider';

/** Every app page but the editor: a centred column that is comfortable to read. */
export default function PagesLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main id="main" className="flex-1 py-10 sm:py-14">
        <Container>
          {/* The query provider wraps page content only. Wrapping the header too (its nav reads
              the URL behind a Suspense boundary) made every /app page fail to hydrate and
              reload in a loop in development. */}
          <QueryProvider>{children}</QueryProvider>
        </Container>
      </main>
    </>
  );
}
