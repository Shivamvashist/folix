import type { Metadata } from 'next';

import { AppHeader } from '@/components/app/app-header';
import { KeepSignedIn } from '@/components/app/keep-signed-in';
import { Container } from '@/components/layout/container';
import { QueryProvider } from '@/components/providers/query-provider';

export const metadata: Metadata = {
  title: { default: 'Portfolios', template: '%s | Folix' },
  robots: { index: false, follow: false },
};

/**
 * The signed-in shell. It does NOT authorise anything: each page under /app calls
 * `requireUser()` itself, because a layout check does not protect its children.
 */
export default function AppLayout({ children }: LayoutProps<'/app'>) {
  return (
    <>
      <KeepSignedIn />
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
