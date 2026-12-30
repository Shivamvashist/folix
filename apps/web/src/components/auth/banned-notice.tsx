import type { ReportReason } from '@folix/schema';
import { Ban } from 'lucide-react';

import { BAN_REASON_TEXT } from '@/lib/report-reasons';

type BannedNoticeProps = {
  reason: ReportReason;
  /** Where to write when we got it wrong. */
  contactEmail: string | null;
};

/** On the sign-in page, for somebody whose account an admin has banned. */
export function BannedNotice({ reason, contactEmail }: BannedNoticeProps) {
  return (
    <div role="alert" className="rounded-3xl border border-destructive/40 bg-card p-5 shadow-soft">
      <p className="flex items-center gap-3 font-display text-xl font-semibold tracking-tight">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-2xl bg-destructive/10 text-destructive"
        >
          <Ban className="size-5" />
        </span>
        Your account is banned
      </p>
      <p className="mt-3 text-sm leading-relaxed">
        You cannot sign in, and your pages are offline. {BAN_REASON_TEXT[reason]}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {contactEmail ? (
          <>
            Think we got it wrong, or want a copy of your details? Write to{' '}
            <a
              href={`mailto:${contactEmail}`}
              className="font-medium break-all text-foreground underline underline-offset-4"
            >
              {contactEmail}
            </a>
            .
          </>
        ) : (
          'Your details are not deleted. We keep them while the ban lasts.'
        )}
      </p>
    </div>
  );
}
