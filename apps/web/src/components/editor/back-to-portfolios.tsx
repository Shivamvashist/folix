import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

/** The way out of the editor. In the toolbar on wide screens, above everything on narrow ones. */
export function BackToPortfolios({ className }: { className?: string }) {
  return (
    <Link
      href={ROUTES.appHome}
      className={cn(
        'inline-flex shrink-0 items-center gap-2 rounded-full py-1 text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      Portfolios
    </Link>
  );
}
