'use client';

import { BannedNotice } from '@/components/auth/banned-notice';
import { OffTemplateNotice } from '@/components/editor/off-template-notice';
import { TakedownNotice } from '@/components/editor/takedown-notice';

const nothing = () => undefined;

/** What a person sees after an admin has stepped in: a template, a page and an account. */
export function AdminNoticesDemo() {
  return (
    <div>
      <OffTemplateNotice templateId="weft" onKeep={nothing} onChoose={nothing} />
      <div className="grid gap-4 md:grid-cols-2">
        <TakedownNotice reason="spam" contactEmail={null} />
        <BannedNotice reason="scam" contactEmail={null} />
      </div>
    </div>
  );
}
