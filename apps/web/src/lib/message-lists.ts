import type { MessageSort, MessageView } from '@folix/schema';
import type { InfiniteData } from '@tanstack/react-query';

import { APP_KEYS } from '@/lib/app-data';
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
export type MessageCursor = { id: string; createdAt: string } | null;
export type ListedPage = Omit<MessagePage, 'messages'> & { messages: ListedMessage[] };
export type MessageLists = InfiniteData<ListedPage, MessageCursor>;

export const getListKey = (filters: MessageFilters) => [...APP_KEYS.messages, 'list', filters] as const;
export const getMessageKey = (id: string | null) => [...APP_KEYS.messages, 'one', id] as const;

/** The list as it opens. Sent along with the first page of the app. */
export const INBOX_KEY = getListKey(DEFAULT_FILTERS);

export const toMessageLists = (messages: ListedMessage[], hasMore = false): MessageLists => ({
  pages: [{ messages, hasMore }],
  pageParams: [null],
});
