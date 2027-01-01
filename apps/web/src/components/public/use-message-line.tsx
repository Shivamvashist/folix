'use client';

import type { MessageDraft } from '@folix/schema';
import type { MessageLine, MessageResult } from '@folix/templates';
import { useMemo } from 'react';

import { ROUTES } from '@/config/routes';
import { sendMessageAction } from '@/server/engagement/send-message.action';

/** Where a page's messages go: to the owner of an address, or nowhere on a draft. */
export type MessageTarget = { slug: string; /** Before links to Folix. */ site: string } | 'draft';

const DRAFT_LINE: MessageLine = {
  send: () => Promise.resolve({ ok: true }),
  note: 'This is a preview, so nothing is sent.',
};

async function sendTo(slug: string, draft: MessageDraft): Promise<MessageResult> {
  const result = await sendMessageAction({ slug, ...draft });
  if (result.ok) return { ok: true };
  const { code, message, fieldErrors = {} } = result.error;
  const errors = { name: fieldErrors.name?.[0], email: fieldErrors.email?.[0], body: fieldErrors.body?.[0] };
  const isInField = code === 'validation' && Object.values(errors).some(Boolean);
  return { ok: false, errors, failure: isInField ? undefined : message };
}

/** The line a template's message box sends through, or null when the owner takes no messages. */
export function useMessageLine(target: MessageTarget | null): MessageLine | null {
  const { slug = null, site = '' } = target === null || target === 'draft' ? {} : target;
  return useMemo(() => {
    if (target === 'draft') return DRAFT_LINE;
    if (slug === null) return null;
    return {
      send: (draft) => sendTo(slug, draft),
      note: (
        <>
          It goes to their Folix inbox, not to the public.{' '}
          <a href={`${site}${ROUTES.privacy}`} target="_blank" className="underline underline-offset-4">
            Privacy
          </a>
        </>
      ),
    };
  }, [target, slug, site]);
}
