import type { MessageStatus, MessageView } from '@folix/schema';
import { and, count, desc, eq, gte, inArray, ne, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { messages, portfolioViews } from '../schema/engagement';
import { portfolios } from '../schema/portfolios';

/**
 * Storage for page views and visitor messages. Reads and changes made for an owner filter by
 * `userId` through the portfolio, so one account never sees another's numbers or messages.
 */

/**
 * Counts one visit to a published page, unless the viewer owns it. One statement: the page is
 * found, the owner check is made and today's row is created or incremented together. Returns
 * whether a visit was counted.
 */
export async function recordView(db: Database, slug: string, viewerId: string | null): Promise<boolean> {
  const result = await db.execute(sql`
    insert into ${portfolioViews} (portfolio_id, day, views)
    select ${portfolios.id}, (now() at time zone 'utc')::date, 1
    from ${portfolios}
    where ${portfolios.slug} = ${slug}
      and ${portfolios.status} = 'published'
      and (${viewerId}::text is null or ${portfolios.userId} <> ${viewerId})
    on conflict (portfolio_id, day) do update set views = ${portfolioViews.views} + 1
  `);
  return (result.rowCount ?? 0) > 0;
}

export type DailyViews = { portfolioId: string; day: string; views: number };

/** Daily visits for every portfolio the user owns, from `since` (a `YYYY-MM-DD` day) on. */
export async function listDailyViews(db: Database, userId: string, since: string): Promise<DailyViews[]> {
  return db
    .select({ portfolioId: portfolioViews.portfolioId, day: portfolioViews.day, views: portfolioViews.views })
    .from(portfolioViews)
    .innerJoin(portfolios, eq(portfolios.id, portfolioViews.portfolioId))
    .where(and(eq(portfolios.userId, userId), gte(portfolioViews.day, since)))
    .orderBy(portfolioViews.day);
}

/** All-time visits per portfolio the user owns. */
export async function listTotalViews(
  db: Database,
  userId: string,
): Promise<{ portfolioId: string; views: number }[]> {
  return db
    .select({
      portfolioId: portfolioViews.portfolioId,
      views: sql<number>`coalesce(sum(${portfolioViews.views}), 0)::int`,
    })
    .from(portfolioViews)
    .innerJoin(portfolios, eq(portfolios.id, portfolioViews.portfolioId))
    .where(eq(portfolios.userId, userId))
    .groupBy(portfolioViews.portfolioId);
}

type MessageLimits = { perSenderPerHour: number; perPagePerDay: number };

type CreateMessageInput = {
  slug: string;
  senderName: string;
  senderEmail: string;
  body: string;
  senderHash: string;
  limits: MessageLimits;
};

export type CreateMessageResult =
  { ok: true } | { ok: false; reason: 'notFound' | 'closed' | 'senderLimit' | 'pageLimit' };

/**
 * Stores a visitor's message to a published page that accepts messages, within two limits:
 * how many one sender can send in an hour (to any page) and how many one page can receive in
 * a day. Counted and written in one transaction, with the page row locked, so a burst of
 * requests cannot slip past the page limit together. The sender is locked too, so writing to
 * many pages at once does not pass theirs.
 *
 * The same message arriving twice (a retry after the reply was lost) is stored once.
 */
export async function createMessage(db: Database, input: CreateMessageInput): Promise<CreateMessageResult> {
  return db.transaction(async (tx) => {
    const [page] = await tx
      .select({ id: portfolios.id, acceptsMessages: portfolios.acceptsMessages })
      .from(portfolios)
      .where(and(eq(portfolios.slug, input.slug), eq(portfolios.status, 'published')))
      .for('update');
    if (!page) return { ok: false, reason: 'notFound' } as const;
    if (!page.acceptsMessages) return { ok: false, reason: 'closed' } as const;

    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${input.senderHash}, 0))`);
    const [duplicate] = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(
          eq(messages.senderHash, input.senderHash),
          eq(messages.portfolioId, page.id),
          eq(messages.body, input.body),
          gte(messages.createdAt, sql`now() - interval '1 hour'`),
        ),
      )
      .limit(1);
    if (duplicate) return { ok: true } as const;

    const [fromSender] = await tx
      .select({ total: count() })
      .from(messages)
      .where(
        and(
          eq(messages.senderHash, input.senderHash),
          gte(messages.createdAt, sql`now() - interval '1 hour'`),
        ),
      );
    if ((fromSender?.total ?? 0) >= input.limits.perSenderPerHour)
      return { ok: false, reason: 'senderLimit' } as const;

    const [toPage] = await tx
      .select({ total: count() })
      .from(messages)
      .where(and(eq(messages.portfolioId, page.id), gte(messages.createdAt, sql`now() - interval '1 day'`)));
    if ((toPage?.total ?? 0) >= input.limits.perPagePerDay)
      return { ok: false, reason: 'pageLimit' } as const;

    await tx.insert(messages).values({
      portfolioId: page.id,
      senderName: input.senderName,
      senderEmail: input.senderEmail,
      body: input.body,
      senderHash: input.senderHash,
    });
    return { ok: true } as const;
  });
}

export type InboxMessage = {
  id: string;
  portfolioId: string;
  slug: string | null;
  senderName: string;
  senderEmail: string;
  body: string;
  status: MessageStatus;
  createdAt: Date;
};

/** A place in the list: the last message already shown. */
export type MessageCursor = { createdAt: Date; id: string };

/**
 * The user's messages across their portfolios, newest first, a page at a time. Archived ones
 * only when asked.
 */
export async function listMessages(
  db: Database,
  userId: string,
  view: MessageView,
  limit: number,
  after?: MessageCursor,
): Promise<InboxMessage[]> {
  return db
    .select({
      id: messages.id,
      portfolioId: messages.portfolioId,
      slug: portfolios.slug,
      senderName: messages.senderName,
      senderEmail: messages.senderEmail,
      body: messages.body,
      status: messages.status,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(portfolios, eq(portfolios.id, messages.portfolioId))
    .where(
      and(
        eq(portfolios.userId, userId),
        view === 'archived' ? eq(messages.status, 'archived') : ne(messages.status, 'archived'),
        after
          ? sql`(date_trunc('milliseconds', ${messages.createdAt}), ${messages.id}) < (${after.createdAt.toISOString()}::timestamptz, ${after.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(desc(sql`date_trunc('milliseconds', ${messages.createdAt})`), desc(messages.id))
    .limit(limit);
}

export async function countUnreadMessages(db: Database, userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(messages)
    .innerJoin(portfolios, eq(portfolios.id, messages.portfolioId))
    .where(and(eq(portfolios.userId, userId), eq(messages.status, 'unread')));
  return row?.total ?? 0;
}

/** The ids, among `messageIds`, that belong to the user. Changes are only made to these. */
async function ownedIds(db: Database, userId: string, messageIds: string[]): Promise<string[]> {
  if (messageIds.length === 0) return [];
  const rows = await db
    .select({ id: messages.id })
    .from(messages)
    .innerJoin(portfolios, eq(portfolios.id, messages.portfolioId))
    .where(and(eq(portfolios.userId, userId), inArray(messages.id, messageIds)));
  return rows.map((row) => row.id);
}

/** Marks messages read, unread or archived. Returns how many changed. */
export async function setMessagesStatus(
  db: Database,
  userId: string,
  messageIds: string[],
  status: MessageStatus,
): Promise<number> {
  const ids = await ownedIds(db, userId, messageIds);
  if (ids.length === 0) return 0;
  const rows = await db
    .update(messages)
    .set({ status, readAt: status === 'unread' ? null : sql`coalesce(${messages.readAt}, now())` })
    .where(inArray(messages.id, ids))
    .returning({ id: messages.id });
  return rows.length;
}

/** Deletes messages for good. Returns how many were deleted. */
export async function deleteMessages(db: Database, userId: string, messageIds: string[]): Promise<number> {
  const ids = await ownedIds(db, userId, messageIds);
  if (ids.length === 0) return 0;
  const rows = await db.delete(messages).where(inArray(messages.id, ids)).returning({ id: messages.id });
  return rows.length;
}

/** Turns the public "Send a message" button on or off. Returns the address to refresh. */
export async function setAcceptsMessages(
  db: Database,
  userId: string,
  portfolioId: string,
  acceptsMessages: boolean,
): Promise<{ slug: string | null } | null> {
  const [row] = await db
    .update(portfolios)
    .set({ acceptsMessages })
    .where(and(eq(portfolios.id, portfolioId), eq(portfolios.userId, userId)))
    .returning({ slug: portfolios.slug });
  return row ?? null;
}
