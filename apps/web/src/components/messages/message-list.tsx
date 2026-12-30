import type { MessageView } from '@folix/schema';
import { Inbox, SearchX } from 'lucide-react';
import type { ReactNode } from 'react';

import type { MessagePageOption } from '@/components/messages/message-filters';
import { MessageRow } from '@/components/messages/message-row';
import type { ListedMessage } from '@/components/messages/use-messages';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const EMPTY: Record<MessageView, { title: string; body: string }> = {
  inbox: {
    title: 'No messages yet',
    body: 'Visitors can write to you from the message box in the Contact section of your page.',
  },
  unread: { title: 'All read', body: 'New messages show up here until you open them.' },
  archived: { title: 'Nothing archived', body: 'Archive a message to keep it out of your inbox.' },
};

type MessageListProps = {
  messages: readonly ListedMessage[];
  pages: readonly MessagePageOption[];
  view: MessageView;
  search: string;
  /** A search or one page: an empty list is then no surprise. */
  isNarrowed: boolean;
  openId: string | null;
  /** The first answer to these filters is on its way. What is shown is from before. */
  isLoading: boolean;
  isFailed: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  onOpen: (id: string) => void;
  onMore: () => void;
  onRetry: () => void;
  onReset: () => void;
};

export function MessageList({
  messages,
  pages,
  view,
  search,
  isNarrowed,
  openId,
  isLoading,
  isFailed,
  hasMore,
  isLoadingMore,
  onOpen,
  onMore,
  onRetry,
  onReset,
}: MessageListProps) {
  if (isFailed) {
    return (
      <Empty title="That did not load" body="Check your connection and try again.">
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </Empty>
    );
  }
  if (messages.length === 0 && !hasMore && !isLoading) {
    return isNarrowed ? (
      <Empty title="Nothing found" body="No message here matches." isSearch>
        <Button variant="outline" size="sm" onClick={onReset}>
          Clear search and page
        </Button>
      </Empty>
    ) : (
      <Empty {...EMPTY[view]} />
    );
  }

  const nameOf = new Map(pages.map((page) => [page.id, page.name]));
  return (
    <div aria-busy={isLoading} className={cn('transition-opacity duration-200', isLoading && 'opacity-50')}>
      <ul className="divide-y divide-border">
        {messages.map((message) => (
          <MessageRow
            key={message.id}
            message={message}
            search={search}
            isOpen={message.id === openId}
            pageName={pages.length > 1 ? (nameOf.get(message.portfolioId) ?? null) : null}
            onOpen={() => onOpen(message.id)}
          />
        ))}
      </ul>
      {hasMore ? (
        <div className="border-t border-border p-3 text-center">
          <Button variant="ghost" size="sm" disabled={isLoadingMore} onClick={onMore}>
            {isLoadingMore ? 'Loading...' : 'Show more'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

type EmptyProps = { title: string; body: string; isSearch?: boolean; children?: ReactNode };

function Empty({ title, body, isSearch = false, children }: EmptyProps) {
  const Icon = isSearch ? SearchX : Inbox;
  return (
    <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
      <Icon aria-hidden="true" className="size-6 text-muted-foreground" />
      <p className="mt-3 font-medium">{title}</p>
      <p className="mt-1 mb-4 max-w-xs text-sm text-muted-foreground">{body}</p>
      {children}
    </div>
  );
}
