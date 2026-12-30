'use client';

import type { MessageStatus } from '@folix/schema';
import { Archive, ArchiveRestore, ArrowLeft, Mail, Reply, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { SenderAvatar } from '@/components/messages/sender-avatar';
import type { ListedMessage } from '@/components/messages/use-messages';
import { CopyButton } from '@/components/shared/copy-button';
import { Button, buttonVariants } from '@/components/ui/button';
import { formatMoment } from '@/lib/format';
import { cn } from '@/lib/utils';

type MessageReaderProps = {
  message: ListedMessage;
  onStatus: (status: MessageStatus) => void;
  onDelete: () => void;
  onClose: () => void;
};

/** One message in full, and what can be done with it. Give it the message's id as its `key`. */
export function MessageReader({ message, onStatus, onDelete, onClose }: MessageReaderProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const isArchived = message.status === 'archived';

  // On a phone the list is gone, and with it the row that was pressed. The keyboard goes on here.
  useEffect(() => {
    const isFocusLost = document.activeElement === null || document.activeElement === document.body;
    if (isFocusLost || document.activeElement?.checkVisibility?.() === false) {
      title.current?.focus({ preventScroll: true });
    }
  }, []);

  return (
    <article aria-labelledby="message-title" className="flex min-h-full flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
        <Button variant="ghost" size="sm" className="lg:hidden" onClick={onClose}>
          <ArrowLeft aria-hidden="true" />
          Messages
        </Button>
        {isConfirming ? (
          <div role="group" aria-label="Delete this message" className="ml-auto flex items-center gap-1">
            <p className="px-2 text-sm">Delete for good?</p>
            <Button variant="destructive" size="sm" autoFocus onClick={onDelete}>
              Delete
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setIsConfirming(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <div className="ml-auto flex items-center lg:ml-0">
            <Button variant="ghost" size="sm" onClick={() => onStatus(isArchived ? 'read' : 'archived')}>
              {isArchived ? <ArchiveRestore aria-hidden="true" /> : <Archive aria-hidden="true" />}
              {isArchived ? 'Move to inbox' : 'Archive'}
            </Button>
            {isArchived ? null : (
              <Button
                variant="ghost"
                size="sm"
                aria-label="Mark as unread"
                onClick={() => onStatus('unread')}
              >
                <Mail aria-hidden="true" />
                <span className="max-sm:sr-only">Mark unread</span>
              </Button>
            )}
            <Button variant="ghost" size="sm" aria-label="Delete" onClick={() => setIsConfirming(true)}>
              <Trash2 aria-hidden="true" />
              <span className="max-sm:sr-only">Delete</span>
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 px-5 py-6 sm:px-8 sm:py-8">
        <header className="flex items-start gap-4">
          <SenderAvatar name={message.senderName} />
          <div className="min-w-0 flex-1">
            <h2
              ref={title}
              id="message-title"
              tabIndex={-1}
              className="font-display text-2xl leading-tight font-semibold tracking-tight wrap-anywhere outline-none"
            >
              {message.senderName}
            </h2>
            <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
              {message.senderEmail || 'No email address left'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              <time dateTime={message.createdAt}>{formatMoment(message.createdAt)}</time>
              {message.slug ? `, from /${message.slug}` : ''}
            </p>
          </div>
        </header>

        <p className="mt-8 max-w-[68ch] leading-relaxed wrap-anywhere whitespace-pre-line">{message.body}</p>

        <div className="mt-8 flex flex-wrap items-center gap-2">
          {message.senderEmail ? (
            <>
              <a
                href={`mailto:${encodeURIComponent(message.senderEmail)}?subject=${encodeURIComponent('Re: your message on Folix')}`}
                className={cn(buttonVariants({ variant: 'default' }))}
              >
                <Reply aria-hidden="true" />
                Reply by email
              </a>
              <CopyButton text={message.senderEmail} label="Copy address" className="h-11" />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              They did not leave an address, so there is no way to answer.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
