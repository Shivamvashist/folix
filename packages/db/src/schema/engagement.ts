import type { MessageStatus } from '@folix/schema';
import { sql } from 'drizzle-orm';
import { check, date, index, integer, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { portfolios } from './portfolios';

/**
 * Visits to a public page, one row per page per day (UTC). A visit is counted once per browser
 * session and never for the owner. Nothing about the visitor is stored.
 */
export const portfolioViews = pgTable(
  'portfolio_views',
  {
    portfolioId: uuid()
      .notNull()
      .references(() => portfolios.id, { onDelete: 'cascade' }),
    day: date({ mode: 'string' }).notNull(),
    views: integer().notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.portfolioId, table.day] })],
);

/**
 * A message a visitor sent from a public page. The sender's address is kept only as a keyed
 * hash (`senderHash`), used to limit how often one visitor can write; it cannot be turned back
 * into an address. Name and email are what the visitor chose to give.
 */
export const messages = pgTable(
  'messages',
  {
    id: uuid().primaryKey().defaultRandom(),
    portfolioId: uuid()
      .notNull()
      .references(() => portfolios.id, { onDelete: 'cascade' }),
    senderName: text().notNull(),
    senderEmail: text().notNull().default(''),
    body: text().notNull(),
    status: text().$type<MessageStatus>().notNull().default('unread'),
    senderHash: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    readAt: timestamp({ withTimezone: true }),
  },
  (table) => [
    index('messages_portfolio_created_idx').on(table.portfolioId, table.createdAt),
    index('messages_sender_created_idx').on(table.senderHash, table.createdAt),
    check('messages_status_check', sql`${table.status} in ('unread', 'read', 'archived')`),
  ],
);

export type MessageRow = typeof messages.$inferSelect;
