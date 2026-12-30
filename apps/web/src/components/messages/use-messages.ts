import type { MessageSort, MessageStatus, MessageView } from '@folix/schema';
import {
  type InfiniteData,
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ActionFailure, retryUnlessActionFailure } from '@/lib/action-failure';
import type { ActionResult } from '@/lib/action-result';
import {
  deleteMessagesAction,
  listMessagesAction,
  markAllReadAction,
  setMessageStatusAction,
} from '@/server/engagement/inbox.action';
import type { MessagePage, OwnerMessage } from '@/server/engagement/messages-data';

export type MessageFilters = {
  view: MessageView;
  sort: MessageSort;
  search: string;
  /** Null for every page. */
  portfolioId: string | null;
};

export const DEFAULT_FILTERS: MessageFilters = {
  view: 'inbox',
  sort: 'newest',
  search: '',
  portfolioId: null,
};

/** A deleted message stays in the list it was loaded with, unseen, so the next page still starts after it. */
export type ListedMessage = OwnerMessage & { isDeleted?: boolean };
type Page = Omit<MessagePage, 'messages'> & { messages: ListedMessage[] };
type Cursor = { id: string; createdAt: string } | null;
type Lists = InfiniteData<Page, Cursor>;

const ALL_LISTS = ['messages'] as const;

async function unwrap<TData>(result: Promise<ActionResult<TData>>): Promise<TData> {
  const answer = await result;
  if (!answer.ok) throw new ActionFailure(answer.error.message);
  return answer.data;
}

const toLists = (messages: ListedMessage[], hasMore = false): Lists => ({
  pages: [{ messages, hasMore }],
  pageParams: [null],
});

type UseMessagesInput = {
  filters: MessageFilters;
  /** The first page without any filter, from the server. */
  firstPage: MessagePage;
  /** The message named in the address, which may be older than anything in the list. */
  linked: OwnerMessage | null;
};

/**
 * The owner's messages in the browser: lists by filter, a page at a time, and what can be done with
 * them. A change shows at once in every list and is taken back if saving fails.
 */
export function useMessages({ filters, firstPage, linked }: UseMessagesInput) {
  const client = useQueryClient();
  const router = useRouter();
  const isDefault = Object.entries(DEFAULT_FILTERS).every(
    ([key, value]) => filters[key as keyof MessageFilters] === value,
  );

  const list = useInfiniteQuery({
    queryKey: [...ALL_LISTS, 'list', filters],
    queryFn: ({ pageParam }): Promise<Page> => unwrap(listMessagesAction({ ...filters, after: pageParam })),
    initialPageParam: null as Cursor,
    getNextPageParam: ({ messages, hasMore }): Cursor | undefined => {
      const last = messages.at(-1);
      return hasMore && last ? { id: last.id, createdAt: last.createdAt } : undefined;
    },
    initialData: isDefault ? toLists(firstPage.messages, firstPage.hasMore) : undefined,
    placeholderData: keepPreviousData,
    retry: retryUnlessActionFailure,
  });

  // Never asked for: it only holds what came with the page, where changes reach it like the rest.
  const { data: single } = useQuery({
    queryKey: [...ALL_LISTS, 'linked', linked?.id ?? null],
    queryFn: () => toLists([]),
    initialData: () => toLists(linked ? [linked] : []),
    enabled: false,
  });

  function patch(isMeant: (message: ListedMessage) => boolean, change: Partial<ListedMessage>) {
    client.setQueriesData<Lists>({ queryKey: ALL_LISTS }, (lists) =>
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

  /** Changes every list at once, and remembers how they were. */
  async function changeNow(isMeant: (message: ListedMessage) => boolean, change: Partial<ListedMessage>) {
    await client.cancelQueries({ queryKey: ALL_LISTS });
    const before = client.getQueriesData<Lists>({ queryKey: ALL_LISTS });
    patch(isMeant, change);
    return { before };
  }

  const settle = {
    retry: retryUnlessActionFailure,
    onError: (
      _error: Error,
      _input: unknown,
      context: { before: [readonly unknown[], Lists | undefined][] } | undefined,
    ) => context?.before.forEach(([key, lists]) => client.setQueryData(key, lists)),
    onSuccess: () => {
      // The other lists are asked for again when they are opened. The one in view is right already.
      void client.invalidateQueries({ queryKey: [...ALL_LISTS, 'list'], refetchType: 'none' });
      // The count in the menu is the server's.
      router.refresh();
    },
  };

  const status = useMutation({
    mutationFn: ({ id, status: next }: { id: string; status: MessageStatus }) =>
      unwrap(setMessageStatusAction({ messageIds: [id], status: next })),
    onMutate: ({ id, status: next }) => changeNow((message) => message.id === id, { status: next }),
    ...settle,
  });
  const remove = useMutation({
    mutationFn: (id: string) => unwrap(deleteMessagesAction({ messageIds: [id] })),
    onMutate: (id) => changeNow((message) => message.id === id, { isDeleted: true }),
    ...settle,
  });
  const readAll = useMutation({
    mutationFn: () => unwrap(markAllReadAction()),
    onMutate: () => changeNow((message) => message.status === 'unread', { status: 'read' }),
    ...settle,
  });

  const loaded = (list.data?.pages ?? []).flatMap((page) => page.messages);
  return {
    list,
    /** What belongs in the open view. A message read just now stays in "Unread" until it is left. */
    shown: loaded.filter(
      (message) => !message.isDeleted && (message.status === 'archived') === (filters.view === 'archived'),
    ),
    find: (id: string) =>
      [...loaded, ...single.pages.flatMap((page) => page.messages)].find(
        (message) => message.id === id && !message.isDeleted,
      ) ?? null,
    status,
    remove,
    readAll,
    error: status.error ?? remove.error ?? readAll.error,
  };
}
