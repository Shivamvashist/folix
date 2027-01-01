import 'server-only';

import {
  countUnreadMessages,
  findMessage,
  type InboxMessage,
  listMessages,
  type MessageCursor,
  type MessageQuery,
} from '@folix/db';
import { z } from 'zod';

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

/** One page of the messages of the signed-in account `userId`, starting after `after`. */
export async function readMessages(
  userId: string,
  query: Omit<MessageQuery, 'limit' | 'after'>,
  after?: MessageCursor,
  limit = MESSAGES_PER_PAGE,
): Promise<MessagePage> {
  // One more than is shown says whether there is another page.
  const rows = await listMessages(db, userId, { ...query, after, limit: limit + 1 });
  return { messages: rows.slice(0, limit).map(toPlain), hasMore: rows.length > limit };
}

/** One message of the signed-in account `userId`, or null. Someone else's is also null. */
export async function readMessage(userId: string, messageId: string): Promise<OwnerMessage | null> {
  if (!z.uuid().safeParse(messageId).success) return null;
  const message = await findMessage(db, userId, messageId);
  return message ? toPlain(message) : null;
}

/** For the count beside "Messages". */
export function readUnreadCount(userId: string): Promise<number> {
  return countUnreadMessages(db, userId);
}
