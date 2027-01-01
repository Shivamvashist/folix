'use client';

import type { MessageStatus } from '@folix/schema';
import { CheckCheck, MailOpen } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { MessageFiltersBar, type MessagePageOption } from '@/components/messages/message-filters';
import { MessageList } from '@/components/messages/message-list';
import { MessageReader } from '@/components/messages/message-reader';
import { getRowId } from '@/components/messages/message-row';
import { useMessages } from '@/components/messages/use-messages';
import { Button } from '@/components/ui/button';
import { getMessageRoute, MESSAGE_PARAM, ROUTES } from '@/config/routes';
import { useOverview } from '@/hooks/use-app-data';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { toFailureMessage } from '@/lib/action-failure';
import { DEFAULT_FILTERS } from '@/lib/message-lists';
import { cn } from '@/lib/utils';
import type { OwnerMessage } from '@/server/engagement/messages-data';

/** How long typing has to rest before it is searched for. */
const SEARCH_AFTER_MS = 300;
/** How long an archived message can be brought back from the notice. */
const NOTICE_MS = 7000;

/**
 * The list of messages and the one that is open, side by side, or one after the other on a phone.
 * Which one is open is in the address, so Back closes it and a link can lead to it.
 */
export function MessagesScreen() {
  const pages = useOverview().portfolios.map((portfolio): MessagePageOption => ({
    id: portfolio.id,
    name: portfolio.slug ? `/${portfolio.slug}` : portfolio.name || 'Untitled portfolio',
  }));
  const openId = useSearchParams().get(MESSAGE_PARAM);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [typed, setTyped] = useState('');
  const search = useDebouncedValue(typed.trim(), SEARCH_AFTER_MS);
  const [archived, setArchived] = useState<{ id: string; from: MessageStatus } | null>(null);
  /** The list is one step back in the history: closing goes there, and does not add a step. */
  const isStepAhead = useRef(false);

  const { list, shown, unreadCount, open, isOpening, status, remove, readAll, error } = useMessages({
    filters: { ...filters, search },
    openId,
  });
  const failure = toFailureMessage(error);

  const markRead = useEffectEvent(() => {
    if (open?.status === 'unread') status.mutate({ id: open.id, status: 'read' });
  });
  // Only when another message opens. Marked unread again, it stays unread.
  const openedId = open?.id;
  useEffect(() => {
    if (openedId) markRead();
  }, [openedId]);

  useEffect(() => {
    if (!archived) return;
    const timer = setTimeout(() => setArchived(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [archived]);

  function handleOpen(id: string) {
    if (id === openId) return;
    if (openId) window.history.replaceState(null, '', getMessageRoute(id));
    else {
      window.history.pushState(null, '', getMessageRoute(id));
      isStepAhead.current = true;
    }
  }

  function handleClose() {
    const row = openId ? getRowId(openId) : null;
    if (isStepAhead.current) window.history.back();
    else window.history.replaceState(null, '', ROUTES.messages);
    isStepAhead.current = false;
    // Back to the row it was opened from, once the list is there again.
    if (row) setTimeout(() => document.getElementById(row)?.focus({ preventScroll: true }), 60);
  }

  function handleStatus(message: OwnerMessage, next: MessageStatus) {
    status.mutate({ id: message.id, status: next });
    if (next === 'archived') setArchived({ id: message.id, from: message.status });
    // What was left unread or put away is not open any more.
    if (next !== 'read') handleClose();
  }

  return (
    <div className="relative grid overflow-clip rounded-3xl border border-border bg-card lg:h-[calc(100svh-var(--bar)-11rem)] lg:min-h-[30rem] lg:grid-cols-[23rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] 2xl:grid-cols-[27rem_minmax(0,1fr)]">
      <section
        aria-label="All messages"
        className={cn(
          'flex min-h-0 min-w-0 flex-col lg:border-r lg:border-border',
          (open || isOpening) && 'max-lg:hidden',
        )}
      >
        <MessageFiltersBar
          filters={filters}
          typed={typed}
          pages={pages}
          unreadCount={unreadCount}
          onChange={(change) => setFilters((current) => ({ ...current, ...change }))}
          onType={setTyped}
        />
        <div className="min-h-0 flex-1 lg:overflow-y-auto lg:overscroll-contain">
          <MessageList
            messages={shown}
            pages={pages}
            view={filters.view}
            search={search}
            isNarrowed={search !== '' || filters.portfolioId !== null}
            openId={open?.id ?? null}
            isLoading={list.isPlaceholderData || list.isPending}
            isFailed={list.isError && !list.data}
            hasMore={list.hasNextPage}
            isLoadingMore={list.isFetchingNextPage}
            onOpen={handleOpen}
            onMore={() => void list.fetchNextPage()}
            onRetry={() => void list.refetch()}
            onReset={() => {
              setTyped('');
              setFilters((current) => ({ ...current, portfolioId: null }));
            }}
          />
        </div>
        {unreadCount > 0 ? (
          <div className="border-t border-border p-1.5">
            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              disabled={readAll.isPending}
              onClick={() => readAll.mutate()}
            >
              <CheckCheck aria-hidden="true" />
              {readAll.isPending ? 'Marking...' : 'Mark all as read'}
            </Button>
          </div>
        ) : null}
      </section>

      <section
        aria-label="Open message"
        className={cn('min-h-0 min-w-0 lg:overflow-y-auto', !open && !isOpening && 'max-lg:hidden')}
      >
        {open ? (
          <MessageReader
            key={open.id}
            message={open}
            onStatus={(next) => handleStatus(open, next)}
            onDelete={() => {
              remove.mutate(open.id);
              handleClose();
            }}
            onClose={handleClose}
          />
        ) : isOpening ? (
          <div
            aria-busy="true"
            aria-label="Opening the message"
            className="animate-pulse space-y-4 p-6 sm:p-8"
          >
            <div className="h-10 w-56 rounded-full bg-muted" />
            <div className="h-40 rounded-2xl bg-muted" />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-10 text-center">
            <MailOpen aria-hidden="true" className="size-7 text-muted-foreground" />
            <p className="mt-4 font-display text-xl font-semibold tracking-tight">
              {openId ? 'That message is gone' : 'Pick a message to read it'}
            </p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {openId ? 'It was deleted, or it was never yours.' : 'It opens here, beside the list.'}
            </p>
          </div>
        )}
      </section>

      {/* What just happened, over the foot of both. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 md:bottom-6"
      >
        {failure || archived ? (
          <p className="pointer-events-auto flex items-center gap-3 rounded-full bg-foreground py-1.5 pr-1.5 pl-5 text-sm text-background shadow-lift">
            <span className={cn(!archived && 'py-2 pr-3.5')}>{failure ?? 'Archived'}</span>
            {archived && !failure ? (
              <button
                type="button"
                onClick={() => {
                  status.mutate({ id: archived.id, status: archived.from });
                  setArchived(null);
                }}
                className="h-9 rounded-full bg-background/15 px-4 font-medium outline-none hover:bg-background/25 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Undo
              </button>
            ) : null}
          </p>
        ) : null}
      </div>
    </div>
  );
}
