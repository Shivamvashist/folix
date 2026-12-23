import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth';
import { portfolios } from './portfolios';

/**
 * Addresses a portfolio has let go of: changed to another, or deleted with the portfolio.
 * Until `holdUntil` the address redirects to the portfolio's current one (while it is
 * published) and nobody else can claim it. After that it is free again.
 *
 * Rows also count address changes for the change limit, so they are kept per user, not per
 * portfolio: deleting a portfolio does not reset the count.
 */
export const slugHistory = pgTable(
  'slug_history',
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull(),
    /** Null once the portfolio is deleted: the hold stays, the redirect ends. */
    portfolioId: uuid().references(() => portfolios.id, { onDelete: 'set null' }),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    releasedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    holdUntil: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('slug_history_slug_idx').on(table.slug),
    index('slug_history_hold_until_idx').on(table.holdUntil),
    index('slug_history_portfolio_id_idx').on(table.portfolioId),
    index('slug_history_user_id_idx').on(table.userId, table.releasedAt),
  ],
);

export type SlugHistoryRow = typeof slugHistory.$inferSelect;
