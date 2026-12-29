'use client';

import type { MessageStatus } from '@folix/schema';
import { Archive, ArchiveRestore, type LucideIcon, Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';

import { formatMoment } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DashboardMessage } from '@/server/engagement/dashboard-data';

const ACTION =
  'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:h-11';

type InboxMessageProps = {
  message: DashboardMessage;
  onStatus: (status: MessageStatus) => void;
  onDelete: () => void;
};

/** One message from a visitor, and what can be done with it. */
export function InboxMessage({ message, onStatus, onDelete }: InboxMessageProps) {
  const isUnread = message.status === 'unread';
  const isArchived = message.status === 'archived';

  return (
    <li className={cn('px-5 py-4', isUnread && 'bg-brand-soft/40')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="min-w-0 font-medium wrap-anywhere">
          {isUnread ? (
            <span role="img" aria-label="Unread" className="mr-2 inline-block size-2 rounded-full bg-brand" />
          ) : null}
          {message.senderName}{' '}
          {message.senderEmail ? (
            <span className="text-sm font-normal text-muted-foreground">{message.senderEmail}</span>
          ) : null}
        </p>
        <p className="text-xs text-muted-foreground">
          {message.slug ? `/${message.slug} · ` : ''}
          <time dateTime={message.createdAt}>{formatMoment(message.createdAt)}</time>
        </p>
      </div>
      <p className="mt-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-line">{message.body}</p>
      <div className="mt-3 -ml-3 flex flex-wrap gap-1">
        {message.senderEmail ? (
          <a
            href={`mailto:${encodeURIComponent(message.senderEmail)}?subject=${encodeURIComponent('Re: your message on Folix')}`}
            onClick={() => {
              if (isUnread) onStatus('read');
            }}
            className={ACTION}
          >
            <Reply aria-hidden="true" className="size-3.5" />
            Reply
          </a>
        ) : null}
        {isArchived ? null : (
          <Action icon={isUnread ? MailOpen : Mail} onClick={() => onStatus(isUnread ? 'read' : 'unread')}>
            {isUnread ? 'Mark read' : 'Mark unread'}
          </Action>
        )}
        <Action
          icon={isArchived ? ArchiveRestore : Archive}
          onClick={() => onStatus(isArchived ? 'read' : 'archived')}
        >
          {isArchived ? 'Move to inbox' : 'Archive'}
        </Action>
        <Action
          icon={Trash2}
          className="hover:bg-destructive/10 hover:text-destructive"
          onClick={() => {
            if (window.confirm(`Delete the message from ${message.senderName}? This cannot be undone.`))
              onDelete();
          }}
        >
          Delete
        </Action>
      </div>
    </li>
  );
}

type ActionProps = { icon: LucideIcon; onClick: () => void; className?: string; children: ReactNode };

function Action({ icon: Icon, onClick, className, children }: ActionProps) {
  return (
    <button type="button" className={cn(ACTION, className)} onClick={onClick}>
      <Icon aria-hidden="true" className="size-3.5" />
      {children}
    </button>
  );
}
