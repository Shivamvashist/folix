import type { ReportReason } from '@folix/db';

import { DeletePortfolio } from '@/components/editor/delete-portfolio';
import { SidebarGroup } from '@/components/editor/sidebar-group';
import { TAKEDOWN_REASON_TEXT } from '@/lib/report-reasons';

type TakedownNoticeProps = {
  portfolioId: string;
  reason: ReportReason | null;
  contactEmail: string | null;
};

/** In place of the publish panel while the page is taken down: why, and what to do about it. */
export function TakedownNotice({ portfolioId, reason, contactEmail }: TakedownNoticeProps) {
  return (
    <SidebarGroup title="Taken down">
      <div className="space-y-3 text-sm leading-relaxed">
        <p className="rounded-xl bg-destructive/10 px-3.5 py-3 font-medium text-destructive">
          We took this page offline. {TAKEDOWN_REASON_TEXT[reason ?? 'other']}
        </p>
        <p className="text-muted-foreground">
          Nobody can visit it, and it cannot be published for now. Your draft is safe, and you can still edit
          it.
        </p>
        <p className="text-muted-foreground">
          {contactEmail ? (
            <>
              Fixed it, or think we got it wrong? Write to{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="font-medium break-all text-foreground underline underline-offset-4"
              >
                {contactEmail}
              </a>
              .
            </>
          ) : (
            'Fix what is wrong in your draft and we will look at it again.'
          )}
        </p>
      </div>
      <div className="mt-4 border-t border-border pt-4">
        <DeletePortfolio portfolioId={portfolioId} isDisabled={false} />
      </div>
    </SidebarGroup>
  );
}
