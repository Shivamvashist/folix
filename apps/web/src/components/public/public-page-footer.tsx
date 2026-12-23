import { Flag } from 'lucide-react';
import Link from 'next/link';

import { MessageDialog } from '@/components/public/message-dialog';
import { getReportRoute, ROUTES } from '@/config/routes';

type PublicPageFooterProps = {
  slug: string;
  ownerName: string;
  /** Whether the owner takes messages from visitors. */
  acceptsMessages: boolean;
};

/**
 * Folix's own line under every public portfolio, outside the template, so it is there whichever
 * template the owner picks: where the page was made, a way to write to the owner (when they
 * take messages) and a way to report the page.
 */
export function PublicPageFooter({ slug, ownerName, acceptsMessages }: PublicPageFooterProps) {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-xs text-muted-foreground">
        <Link href={ROUTES.home} className="rounded-sm transition-colors hover:text-foreground">
          Made with <span className="font-display font-semibold text-foreground">Folix</span>
        </Link>
        <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {acceptsMessages ? <MessageDialog slug={slug} ownerName={ownerName} /> : null}
          <Link
            href={getReportRoute(slug)}
            rel="nofollow"
            className="inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-foreground"
          >
            <Flag aria-hidden="true" className="size-3" />
            Report this page
          </Link>
        </span>
      </div>
    </footer>
  );
}
