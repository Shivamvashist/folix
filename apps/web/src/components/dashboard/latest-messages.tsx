import { ArrowRight, Mail } from 'lucide-react';
import Link from 'next/link';

import { SenderAvatar } from '@/components/messages/sender-avatar';
import { Panel } from '@/components/shared/panel';
import { getMessageRoute, ROUTES } from '@/config/routes';
import { formatShortDay } from '@/lib/format';
import { cn } from '@/lib/utils';
import { countMyUnreadMessages, listMyMessages } from '@/server/engagement/messages-data';

/** How many fit beside the chart. */
const SHOWN = 5;

/** The newest messages, each a link to itself on the messages page. */
export async function LatestMessages() {
  const [{ messages }, unread] = await Promise.all([
    listMyMessages({ view: 'inbox' }, undefined, SHOWN),
    countMyUnreadMessages(),
  ]);

  return (
    <Panel className="flex flex-col p-0 sm:p-0">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5 sm:px-6">
        <h2 className="font-display text-xl font-semibold tracking-tight">Latest messages</h2>
        <p className="text-sm text-muted-foreground">{unread === 0 ? 'All read' : `${unread} unread`}</p>
      </div>

      {messages.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <Mail aria-hidden="true" className="size-6 text-muted-foreground" />
          <p className="mt-3 font-medium">No messages yet</p>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Visitors can write to you from the Contact section of your page.
          </p>
        </div>
      ) : (
        <>
          <ul className="mt-3 flex-1 divide-y divide-border border-y border-border">
            {messages.map((message) => {
              const isUnread = message.status === 'unread';
              return (
                <li key={message.id}>
                  <Link
                    href={getMessageRoute(message.id)}
                    className="flex gap-3 px-5 py-3 transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-6"
                  >
                    <SenderAvatar name={message.senderName} isUnread={isUnread} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3 text-sm">
                        <span className={cn('truncate', isUnread ? 'font-semibold' : 'font-medium')}>
                          {message.senderName}
                        </span>
                        <time dateTime={message.createdAt} className="shrink-0 text-xs text-muted-foreground">
                          {formatShortDay(message.createdAt)}
                        </time>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                        {message.body}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href={ROUTES.messages}
            className="group flex items-center gap-2 rounded-b-3xl px-5 py-4 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-6"
          >
            Open all messages
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </>
      )}
    </Panel>
  );
}
