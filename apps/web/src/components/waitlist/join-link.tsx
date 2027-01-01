'use client';

import { ArrowDown } from 'lucide-react';

import { LinkButton } from '@/components/shared/link-button';
import { focusWaitlist } from '@/components/waitlist/focus-waitlist';
import { WAITLIST_FORM_ID } from '@/config/routes';
import { WAITLIST } from '@/content/waitlist';

/** The way down to the form, for those who do not need to see the machine first. */
export function JoinLink() {
  return (
    <LinkButton
      href={`#${WAITLIST_FORM_ID}`}
      variant="brand"
      size="lg"
      className="w-full sm:w-auto"
      onClick={focusWaitlist}
    >
      {WAITLIST.hero.cta}
      <ArrowDown aria-hidden="true" />
    </LinkButton>
  );
}
