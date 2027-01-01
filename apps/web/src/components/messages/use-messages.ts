import type { MessageStatus } from '@folix/schema';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect } from 'react';

import { usePulse } from '@/hooks/use-app-data';
import { ActionFailure, retryUnlessActionFailure } from '@/lib/action-failure';
import type { ActionResult } from '@/lib/action-result';
import { APP_KEYS, type Pulse } from '@/lib/app-data';
import {
  getListKey,
  getMessageKey,
  type ListedMessage,
  type ListedPage,
  type MessageCursor,
  type MessageFilters,
  type MessageLists,
  toMessageLists,
} from '@/lib/message-lists';
import { readAppApi } from '@/lib/read-app-api';
import {
  deleteMessagesAction,
  markAllReadAction,
  setMessageStatusAction,
} from '@/server/engagement/inbox.action';
import type { OwnerMessage } from '@/server/engagement/messages-data';

const ALL_LISTS = APP_KEYS.messages;

async function unwrap<TData>(result: Promise<ActionResult<TData>>): Promise<TData> {
  const answer = await result;
  if (!answer.ok) throw new ActionFailure(answer.error.message);
  return answer.data;
}

type Before = { lists: [readonly unknown[], MessageLists | undefined][]; pulse: Pulse | undefined };

type UseMessagesInput = {
  filters: MessageFilters;
  /** The message that is open, which may be older than anything in the list. */
  openId: string | null;
};

/**
 * The owner's messages in the browser: lists by filter, a page at a time, and what can be done with
 * them. A change shows at once in every list and in every count, and is taken back if saving fails.
 */
export function useMessages({ filters, openId }: UseMessagesInput) {
  const client = useQueryClient();
  const { pulse } = usePulse();

  const list = useInfiniteQuery({
    queryKey: getListKey(filters),
    queryFn: ({ pageParam, signal }) =>
      readAppApi<ListedPage>(
        'messages',
        { ...filters, afterId: pageParam?.id, afterTime: pageParam?.createdAt },
        signal,
      ),
    initialPageParam: null as MessageCursor,
    getNextPageParam: ({ messages, hasMore }): MessageCursor | undefined => {
      const last = messages.at(-1);
      return hasMore && last ? { id: last.id, createdAt: last.createdAt } : undefined;
    },
    placeholderData: keepPreviousData,
    retry: retryUnlessActionFailure,
  });
  const loaded = (list.data?.pages ?? []).flatMap((page) => page.messages);
  const listed = loaded.find((message) => message.id === openId);

  // The open message, kept by itself: a list that is read again may no longer have it.
  const single = useQuery({
    queryKey: getMessageKey(openId),
    queryFn: async ({ signal }) =>
      toMessageLists([await readAppApi<OwnerMessage>(`messages/${openId}`, {}, signal)]),
    enabled: openId !== null && !listed,
    staleTime: Infinity,
    retry: retryUnlessActionFailure,
  });
  useEffect(() => {
    if (!listed) return;
    client.setQueryData<MessageLists>(getMessageKey(listed.id), toMessageLists([listed]));
  }, [client, listed]);

  // A message that arrived since the list was read: the list is read again, behind what is on screen.
  const newest = pulse.latest[0];
  const isBehind =
    newest !== undefined &&
    list.data !== undefined &&
    !client
      .getQueriesData<MessageLists>({ queryKey: ALL_LISTS })
      .some(([, lists]) => lists?.pages.some((page) => page.messages.some(({ id }) => id === newest.id)));
  const newestId = newest?.id;
  useEffect(() => {
    if (isBehind) void client.invalidateQueries({ queryKey: [...ALL_LISTS, 'list'] });
  }, [client, isBehind, newestId]);

  function patch(isMeant: (message: ListedMessage) => boolean, change: Partial<ListedMessage>) {
    client.setQueriesData<MessageLists>({ queryKey: ALL_LISTS }, (lists) =>
      lists
        ? {
            ...lists,
            pages: lists.pages.map((page) => ({
              ...page,
              messages: page.messages.map((message) =>
                isMeant(message) ? { ...message, ...change } : message,
              ),
            })),
          }
        : lists,
    );
  }

  /** Changes every list and the counts at once, and remembers how they were. */
  async function changeNow(
    isMeant: (message: ListedMessage) => boolean,
    change: Partial<ListedMessage>,
    countUnread: (unread: number) => number,
  ): Promise<Before> {
    await Promise.all([
      client.cancelQueries({ queryKey: ALL_LISTS }),
      client.cancelQueries({ queryKey: APP_KEYS.pulse }),
    ]);
    const before: Before = {
      lists: client.getQueriesData<MessageLists>({ queryKey: ALL_LISTS }),
      pulse: client.getQueryData<Pulse>(APP_KEYS.pulse),
    };
    patch(isMeant, change);
    client.setQueryData<Pulse>(
      APP_KEYS.pulse,
      (now) =>
        now && {
          ...now,
          unread: Math.max(0, countUnread(now.unread)),
          latest: now.latest
            .map((message) => (isMeant(message) ? { ...message, ...change } : message))
            .filter((message) => message.status !== 'archived' && !('isDeleted' in message)),
        },
    );
    return before;
  }

  const settle = {
    // The counts are the server's. The lists are asked for again when they are opened.
    meta: { changes: ['pulse'] as const },
    retry: retryUnlessActionFailure,
    onError: (_error: Error, _input: unknown, before: Before | undefined) => {
      before?.lists.forEach(([key, lists]) => client.setQueryData(key, lists));
      if (before?.pulse) client.setQueryData(APP_KEYS.pulse, before.pulse);
    },
    onSuccess: () => void client.invalidateQueries({ queryKey: [...ALL_LISTS, 'list'], refetchType: 'none' }),
  };

  /** What a change of one message does to the number of unread ones. */
  const getUnreadChange = (id: string, next: MessageStatus | null) => {
    const wasUnread = find(id)?.status === 'unread';
    return Number(next === 'unread') - Number(wasUnread);
  };

  const status = useMutation({
    mutationFn: ({ id, status: next }: { id: string; status: MessageStatus }) =>
      unwrap(setMessageStatusAction({ messageIds: [id], status: next })),
    onMutate: ({ id, status: next }) => {
      const change = getUnreadChange(id, next);
      return changeNow(
        (message) => message.id === id,
        { status: next },
        (unread) => unread + change,
      );
    },
    ...settle,
  });
  const remove = useMutation({
    mutationFn: (id: string) => unwrap(deleteMessagesAction({ messageIds: [id] })),
    onMutate: (id) => {
      const change = getUnreadChange(id, null);
      return changeNow(
        (message) => message.id === id,
        { isDeleted: true },
        (unread) => unread + change,
      );
    },
    ...settle,
  });
  const readAll = useMutation({
    mutationFn: () => unwrap(markAllReadAction()),
    onMutate: () =>
      changeNow(
        (message) => message.status === 'unread',
        { status: 'read' },
        () => 0,
      ),
    ...settle,
  });

  function find(id: string): ListedMessage | null {
    const kept = client.getQueryData<MessageLists>(getMessageKey(id));
    return (
      [...loaded, ...(kept?.pages ?? []).flatMap((page) => page.messages)].find(
        (message) => message.id === id && !message.isDeleted,
      ) ?? null
    );
  }

  const open = [...loaded, ...(single.data?.pages ?? []).flatMap((page) => page.messages)].find(
    (message) => message.id === openId && !message.isDeleted,
  );
  return {
    list,
    /** What belongs in the open view. A message read just now stays in "Unread" until it is left. */
    shown: loaded.filter(
      (message) => !message.isDeleted && (message.status === 'archived') === (filters.view === 'archived'),
    ),
    unreadCount: pulse.unread,
    open: open ?? null,
    /** An older message, named in the address, is on its way. */
    isOpening: single.isLoading,
    status,
    remove,
    readAll,
    error: status.error ?? remove.error ?? readAll.error,
  };
}
