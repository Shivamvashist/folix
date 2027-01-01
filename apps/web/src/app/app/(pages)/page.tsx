import { SignedInOnly } from '@/components/app/signed-in-only';
import { PortfoliosScreen } from '@/components/portfolios/portfolios-screen';
import { AppDataBoundary } from '@/components/providers/app-data';
import { ROUTES } from '@/config/routes';

export default function PortfoliosPage() {
  return (
    <>
      <SignedInOnly returnTo={ROUTES.appHome} />
      <AppDataBoundary fallback={<PortfoliosSkeleton />}>
        <PortfoliosScreen />
      </AppDataBoundary>
    </>
  );
}

function PortfoliosSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your portfolios" className="animate-pulse">
      <div className="h-10 w-56 rounded-xl bg-muted" />
      <div className="mt-3 h-5 w-96 max-w-full rounded-full bg-muted" />
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:gap-6">
        <div className="aspect-[4/3] rounded-3xl bg-muted" />
        <div className="aspect-[4/3] rounded-3xl bg-muted" />
      </div>
    </div>
  );
}
