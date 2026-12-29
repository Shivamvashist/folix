import { index, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * How often something was done lately: one row per limit and per visitor, account or address.
 * `key` is a keyed hash made by the app, so the table never says who it is about. Rows mean
 * nothing after `resetAt` and are cleared once a day.
 */
export const rateLimits = pgTable(
  'rate_limits',
  {
    key: text().primaryKey(),
    count: integer().notNull(),
    resetAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [index('rate_limits_reset_at_idx').on(table.resetAt)],
);
