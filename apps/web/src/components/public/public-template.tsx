'use client';

import type { PublicContent, TemplateId, Theme } from '@folix/schema';
import { STATIC_UI } from '@folix/templates';
import { useMemo } from 'react';

import { type MessageTarget, useMessageLine } from '@/components/public/use-message-line';
import { LiveTemplate } from '@/components/templates/live-template';

type PublicTemplateProps = {
  templateId: TemplateId;
  /** Goes to the browser as data, so only what the owner shows: see `toPublicContent`. */
  content: PublicContent;
  theme: Theme;
  /** Null when the owner takes no messages. */
  messagesTo: MessageTarget | null;
};

/** A portfolio as visitors see it. The whole page is in the server's HTML. */
export function PublicTemplate({ templateId, content, theme, messagesTo }: PublicTemplateProps) {
  const messages = useMessageLine(messagesTo);
  const ui = useMemo(() => ({ ...STATIC_UI, messages }), [messages]);
  return <LiveTemplate templateId={templateId} content={content} theme={theme} ui={ui} />;
}
