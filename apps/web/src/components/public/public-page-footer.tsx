import { Flag } from 'lucide-react';

import { MessageDialog } from '@/components/public/message-dialog';
import { getReportRoute, ROUTES } from '@/config/routes';

type PublicPageFooterProps = {
  slug: string;
  /** Put before links to Folix when the page is at an address of its own. */
  site?: string;
  ownerName: string;
  /** The owner takes messages, and the page has no Contact section to write in. */
  hasMessageLink: boolean;
  /** Without "Made with Folix". The way to report the page always stays. */
  hidesBadge: boolean;
};

/**
 * Folix's own line under every public portfolio, outside the template, so it is there whichever
 * template the owner picks: where the page was made and a way to report it. The message box is in the
 * template's Contact section. Only when that is hidden does this line hold a link to one.
 */
export function PublicPageFooter({
  slug,
  site = '',
  ownerName,
  hasMessageLink,
  hidesBadge,
}: PublicPageFooterProps) {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4 text-xs text-muted-foreground">
        {hidesBadge ? null : (
          <a href={site || ROUTES.home} className="rounded-sm transition-colors hover:text-foreground">
            Made with <span className="font-display font-semibold text-foreground">Folix</span>
          </a>
        )}
        <span className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-2">
          {hasMessageLink ? <MessageDialog slug={slug} site={site} ownerName={ownerName} /> : null}
          <a
            href={`${site}${getReportRoute(slug)}`}
            rel="nofollow"
            className="inline-flex items-center gap-1.5 rounded-sm transition-colors hover:text-foreground"
          >
            <Flag aria-hidden="true" className="size-3" />
            Report this page
          </a>
        </span>
      </div>
    </footer>
  );
}
