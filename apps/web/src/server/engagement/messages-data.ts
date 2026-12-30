import 'server-only';

import {
  countUnreadMessages,
  findMessage,
  type InboxMessage,
  listMessages,
  type MessageCursor,
  type MessageQuery,
} from '@folix/db';
import { cache } from 'react';
import { z } from 'zod';

import { requireUser } from '@/server/auth/session';
import { db } from '@/server/db';

const MESSAGES_PER_PAGE = 30;

/** A message as the browser gets it: the moment is text. */
export type OwnerMessage = Omit<InboxMessage, 'createdAt'> & { createdAt: string };

/** Some messages, and whether there are more after them. */
export type MessagePage = { messages: OwnerMessage[]; hasMore: boolean };

const toPlain = (message: InboxMessage): OwnerMessage => ({
  ...message,
  createdAt: message.createdAt.toISOString(),
});

/** One page of the signed-in user's messages, starting after `after`. */
export async function listMyMessages(
  query: Omit<MessageQuery, 'limit' | 'after'>,
  after?: MessageCursor,
  limit = MESSAGES_PER_PAGE,
): Promise<MessagePage> {
  const user = await requireUser();
  // One more than is shown says whether there is another page.
  const rows = await listMessages(db, user.id, { ...query, after, limit: limit + 1 });
  return { messages: rows.slice(0, limit).map(toPlain), hasMore: rows.length > limit };
}

/** One of the signed-in user's messages, or null. Someone else's is also null. */
export async function findMyMessage(messageId: string | undefined): Promise<OwnerMessage | null> {
  const user = await requireUser();
  if (!z.uuid().safeParse(messageId).success) return null;
  const message = await findMessage(db, user.id, messageId as string);
  return message ? toPlain(message) : null;
}

/** For the count beside "Messages", which several parts of one screen show. */
export const countMyUnreadMessages = cache(async (): Promise<number> => {
  const user = await requireUser();
  return countUnreadMessages(db, user.id);
});
