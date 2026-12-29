'use client';

import type { MessageStatus, MessageView } from '@folix/schema';
import { useMutation } from '@tanstack/react-query';
import { Inbox as InboxIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { InboxMessage } from '@/components/dashboard/inbox-message';
import { Button } from '@/components/ui/button';
import { ActionFailure, retryUnlessActionFailure, toFailureMessage } from '@/lib/action-failure';
import { cn } from '@/lib/utils';
import type { DashboardMessage, MessagePage } from '@/server/engagement/dashboard-data';
import {
  deleteMessagesAction,
  listOlderMessagesAction,
  setMessageStatusAction,
} from '@/server/engagement/inbox.action';

type Change = { id: string } & ({ kind: 'status'; status: MessageStatus } | { kind: 'delete' });

type InboxProps = Record<MessageView, MessagePage> & { unreadCount: number };

const VIEWS = [
  { id: 'inbox', label: 'Inbox' },
  { id: 'archived', label: 'Archived' },
] as const;

/**
 * Messages visitors sent from the public pages. Inbox and Archived views; each message can be
 * marked read or unread, archived, restored or deleted. Changes show at once and are undone if
 * the save fails. The newest come with the page, older ones when they are asked for.
 */
export function Inbox({ inbox, archived, unreadCount }: InboxProps) {
  const router = useRouter();
  const [view, setView] = useState<MessageView>('inbox');
  const [older, setOlder] = useState<Partial<Record<MessageView, MessagePage>>>({});
  // Optimistic changes, keyed by message id, until the server's list catches up.
  const [pending, setPending] = useState<Record<string, MessageStatus | 'deleted'>>({});

  const change = useMutation({
    mutationFn: async (input: Change) => {
      const result =
        input.kind === 'delete'
          ? await deleteMessagesAction({ messageIds: [input.id] })
          : await setMessageStatusAction({ messageIds: [input.id], status: input.status });
      if (!result.ok) throw new ActionFailure(result.error.message);
    },
    retry: retryUnlessActionFailure,
    onMutate: (input) =>
      setPending((current) => ({
        ...current,
        [input.id]: input.kind === 'delete' ? 'deleted' : input.status,
      })),
    onError: (_error, input) => setPending(({ [input.id]: _undone, ...rest }) => rest),
    onSuccess: () => router.refresh(),
  });

  const lastPage = older[view] ?? { inbox, archived }[view];
  const more = useMutation({
    mutationFn: async () => {
      const last = lastPage.messages.at(-1);
      if (!last) return;
      const result = await listOlderMessagesAction({
        view,
        after: { id: last.id, createdAt: last.createdAt },
      });
      if (!result.ok) throw new ActionFailure(result.error.message);
      const page = result.data;
      setOlder((current) => ({
        ...current,
        [view]: { messages: [...(current[view]?.messages ?? []), ...page.messages], hasMore: page.hasMore },
      }));
    },
    retry: retryUnlessActionFailure,
  });

  // The server's own page comes last, so what it says about a message wins.
  const known = new Map<string, DashboardMessage>();
  for (const page of [older.inbox, older.archived, inbox, archived]) {
    for (const message of page?.messages ?? []) known.set(message.id, message);
  }
  const shown = [...known.values()]
    .flatMap((message) => {
      const status = pending[message.id] ?? message.status;
      return status === 'deleted' ? [] : [{ ...message, status }];
    })
    .filter((message) => (message.status === 'archived') === (view === 'archived'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
  const failure = toFailureMessage(change.error ?? more.error);

  return (
    <div className="rounded-3xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div role="group" aria-label="Show" className="flex gap-1">
          {VIEWS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={view === item.id}
              onClick={() => setView(item.id)}
              className={cn(
                'h-9 rounded-full px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                view === item.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-accent',
              )}
            >
              {item.label}
              {item.id === 'inbox' && unreadCount > 0 ? (
                <span className="ml-2 rounded-full bg-brand px-1.5 py-0.5 text-xs text-brand-foreground tabular-nums">
                  {unreadCount}
                  <span className="sr-only"> unread</span>
                </span>
              ) : null}
            </button>
          ))}
        </div>
        {failure ? (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        ) : null}
      </div>

      {shown.length === 0 && !lastPage.hasMore ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <InboxIcon aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="mt-3 font-medium">{view === 'inbox' ? 'No messages yet' : 'Nothing archived'}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {view === 'inbox'
              ? 'Visitors can write to you from the message box in the Contact section of your page.'
              : 'Archive a message to keep it out of your inbox.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {shown.map((message) => (
            <InboxMessage
              key={message.id}
              message={message}
              onStatus={(status) => change.mutate({ id: message.id, kind: 'status', status })}
              onDelete={() => change.mutate({ id: message.id, kind: 'delete' })}
            />
          ))}
        </ul>
      )}

      {lastPage.hasMore ? (
        <div className="border-t border-border p-3 text-center">
          <Button variant="ghost" disabled={more.isPending} onClick={() => more.mutate()}>
            {more.isPending ? 'Loading...' : 'Show older messages'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
