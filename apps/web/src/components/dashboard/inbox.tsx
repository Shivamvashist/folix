'use client';

import type { MessageStatus } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Inbox as InboxIcon, Mail, MailOpen, Reply, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { cn } from '@/lib/utils';
import type { DashboardMessage } from '@/server/engagement/dashboard-data';
import { deleteMessagesAction, setMessageStatusAction } from '@/server/engagement/inbox.action';

const WHEN = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

const ACTION =
  'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40';

type Change = { id: string } & ({ kind: 'status'; status: MessageStatus } | { kind: 'delete' });

class InboxFailure extends Error {}

/**
 * Messages visitors sent from the public pages. Inbox and Archived views; each message can be
 * marked read or unread, archived, restored or deleted. Changes show at once and are undone if
 * the save fails. Replying opens the visitor's email in the owner's mail app.
 */
export function Inbox({ inbox, archived }: { inbox: DashboardMessage[]; archived: DashboardMessage[] }) {
  const router = useRouter();
  const [view, setView] = useState<'inbox' | 'archived'>('inbox');
  // Optimistic changes, keyed by message id, until the server's list catches up.
  const [pending, setPending] = useState<Record<string, MessageStatus | 'deleted'>>({});

  const change = useMutation({
    mutationFn: async (input: Change) => {
      const result =
        input.kind === 'delete'
          ? await deleteMessagesAction({ messageIds: [input.id] })
          : await setMessageStatusAction({ messageIds: [input.id], status: input.status });
      if (!result.ok) throw new InboxFailure(result.error.message);
    },
    onMutate: (input) =>
      setPending((current) => ({
        ...current,
        [input.id]: input.kind === 'delete' ? 'deleted' : input.status,
      })),
    onError: (_error, input) =>
      setPending((current) => {
        const next = { ...current };
        delete next[input.id];
        return next;
      }),
    onSuccess: () => router.refresh(),
  });

  const all = [...inbox, ...archived]
    .map((message) => {
      const override = pending[message.id];
      return override ? { ...message, status: override } : message;
    })
    .filter((message) => message.status !== 'deleted') as DashboardMessage[];
  const shown = all
    .filter((message) =>
      view === 'archived' ? message.status === 'archived' : message.status !== 'archived',
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = all.filter((message) => message.status === 'unread').length;

  return (
    <div className="rounded-3xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div role="group" aria-label="Show" className="flex gap-1">
          {(['inbox', 'archived'] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={view === item}
              onClick={() => setView(item)}
              className={cn(
                'h-9 rounded-full px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                view === item ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-accent',
              )}
            >
              {item === 'inbox' ? 'Inbox' : 'Archived'}
              {item === 'inbox' && unread > 0 ? (
                <span className="ml-2 rounded-full bg-brand px-1.5 py-0.5 text-xs text-brand-foreground tabular-nums">
                  {unread}
                </span>
              ) : null}
            </button>
          ))}
        </div>
        {change.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {change.error instanceof InboxFailure ? change.error.message : 'That did not save. Try again.'}
          </p>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <InboxIcon aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="mt-3 font-medium">{view === 'inbox' ? 'No messages yet' : 'Nothing archived'}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {view === 'inbox'
              ? 'Visitors can write to you from the "Send a message" link under your published page.'
              : 'Archive a message to keep it out of your inbox.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {shown.map((message) => {
            const isUnread = message.status === 'unread';
            const isArchived = message.status === 'archived';
            return (
              <li key={message.id} className={cn('px-5 py-4', isUnread && 'bg-brand-soft/40')}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="flex items-center gap-2 font-medium">
                    {isUnread ? <span className="size-2 rounded-full bg-brand" aria-label="Unread" /> : null}
                    {message.senderName}
                    {message.senderEmail ? (
                      <span className="text-sm font-normal text-muted-foreground">{message.senderEmail}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {message.slug ? `/${message.slug} · ` : ''}
                    <time dateTime={message.createdAt}>{WHEN.format(new Date(message.createdAt))}</time>
                  </p>
                </div>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{message.body}</p>
                <div className="mt-3 -ml-3 flex flex-wrap gap-1">
                  {message.senderEmail ? (
                    <a
                      href={`mailto:${message.senderEmail}?subject=${encodeURIComponent('Re: your message on Folix')}`}
                      onClick={() => {
                        if (isUnread) change.mutate({ id: message.id, kind: 'status', status: 'read' });
                      }}
                      className={ACTION}
                    >
                      <Reply aria-hidden="true" className="size-3.5" />
                      Reply
                    </a>
                  ) : null}
                  {!isArchived ? (
                    <button
                      type="button"
                      className={ACTION}
                      onClick={() =>
                        change.mutate({
                          id: message.id,
                          kind: 'status',
                          status: isUnread ? 'read' : 'unread',
                        })
                      }
                    >
                      {isUnread ? (
                        <MailOpen aria-hidden="true" className="size-3.5" />
                      ) : (
                        <Mail aria-hidden="true" className="size-3.5" />
                      )}
                      {isUnread ? 'Mark read' : 'Mark unread'}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={ACTION}
                    onClick={() =>
                      change.mutate({
                        id: message.id,
                        kind: 'status',
                        status: isArchived ? 'read' : 'archived',
                      })
                    }
                  >
                    {isArchived ? (
                      <ArchiveRestore aria-hidden="true" className="size-3.5" />
                    ) : (
                      <Archive aria-hidden="true" className="size-3.5" />
                    )}
                    {isArchived ? 'Move to inbox' : 'Archive'}
                  </button>
                  <button
                    type="button"
                    className={cn(ACTION, 'hover:bg-destructive/10 hover:text-destructive')}
                    onClick={() => {
                      if (
                        window.confirm(
                          `Delete the message from ${message.senderName}? This cannot be undone.`,
                        )
                      )
                        change.mutate({ id: message.id, kind: 'delete' });
                    }}
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
