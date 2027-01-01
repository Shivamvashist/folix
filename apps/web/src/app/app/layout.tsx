import type { Metadata } from 'next';

import { KeepSignedIn } from '@/components/app/keep-signed-in';
import { PremiumProvider } from '@/components/premium/premium-provider';
import { AppDataProvider } from '@/components/providers/app-data';
import { QueryProvider } from '@/components/providers/query-provider';
import { VisitBeacon } from '@/components/shared/visit-beacon';
import { loadAppData } from '@/server/app-data/app-data';

export const metadata: Metadata = {
  title: { default: 'Portfolios', template: '%s | Folix' },
  robots: { index: false, follow: false },
};

/**
 * What every signed-in page shares. It does NOT authorise anything: each page under /app calls
 * `requireUser()` itself, because a layout check does not protect its children.
 *
 * The header and the width are set one level down: `(pages)` is a centred column, `(editor)` uses
 * the whole window. The groups do not show in the address.
 */
export default function AppLayout({ children }: LayoutProps<'/app'>) {
  return (
    <QueryProvider>
      <KeepSignedIn />
      <VisitBeacon area="app" />
      {/* Not awaited: the page does not wait for it, and every tab is ready once it has arrived. */}
      <AppDataProvider data={loadAppData()}>
        <PremiumProvider>{children}</PremiumProvider>
      </AppDataProvider>
    </QueryProvider>
  );
}
