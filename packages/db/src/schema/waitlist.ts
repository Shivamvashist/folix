import { WAITLIST_LIMITS } from '@folix/schema';
import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * People who asked to be told when Folix opens. Not accounts: nobody here can sign in. What was not
 * answered is null, so no answer never counts as one.
 */
export const waitlist = pgTable(
  'waitlist',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    /** In small letters. One address is on the list once. */
    email: text().notNull().unique(),
    /** What they would pay a month, in rupees. The highest stands for that much or more. Zero is an answer. Null is none. */
    monthlyPriceInr: integer(),
    feedback: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('waitlist_created_idx').on(table.createdAt),
    check(
      'waitlist_price_check',
      sql`${table.monthlyPriceInr} between 0 and ${sql.raw(String(WAITLIST_LIMITS.priceMax))}`,
    ),
  ],
);
