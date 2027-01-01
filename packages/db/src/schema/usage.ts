import { AREAS, SOURCES, type VisitArea, type VisitSource } from '@folix/schema';
import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

import { users } from './auth';

/** How much Folix itself is used. Numbers per day (UTC), and nothing about a visitor. */

const toList = (values: readonly string[]) => sql.raw(values.map((value) => `'${value}'`).join(', '));

/**
 * Visits to Folix itself, one per browser session, for the part of it where the visit began. Public
 * portfolios are counted on their own.
 */
export const siteVisits = pgTable(
  'site_visits',
  {
    day: date({ mode: 'string' }).notNull(),
    area: text().$type<VisitArea>().notNull(),
    source: text().$type<VisitSource>().notNull(),
    visits: integer().notNull().default(0),
    /**
     * How many of those visits were by somebody new: new that day, that month, and ever. Adding up
     * `monthVisitors` over a month gives its different visitors, which visits alone cannot say.
     */
    dayVisitors: integer().notNull().default(0),
    monthVisitors: integer().notNull().default(0),
    firstVisitors: integer().notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.area, table.source] }),
    check('site_visits_area_check', sql`${table.area} in (${toList(AREAS)})`),
    check('site_visits_source_check', sql`${table.source} in (${toList(SOURCES)})`),
  ],
);

/** On which days an account was used. Kept for 13 months, and gone with the account. */
export const userDays = pgTable(
  'user_days',
  {
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    day: date({ mode: 'string' }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.day] }), index('user_days_day_idx').on(table.day)],
);

/** What is counted as it happens. A deleted account or page takes its row along, but not its count. */
export const COUNT_NAMES = [
  'accountCreated',
  'accountDeleted',
  'pageCreated',
  'pagePublished',
  'pageDeleted',
] as const;
export type CountName = (typeof COUNT_NAMES)[number];

/**
 * How often something happened on a day. Triggers in the database write it (migration 0007), so no code
 * path can forget to. Never write to it from the app.
 */
export const dailyCounts = pgTable(
  'daily_counts',
  {
    day: date({ mode: 'string' }).notNull(),
    name: text().$type<CountName>().notNull(),
    total: integer().notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.name] }),
    check('daily_counts_name_check', sql`${table.name} in (${toList(COUNT_NAMES)})`),
  ],
);

/**
 * What a model costs from a moment on, in millionths of a US dollar for a million tokens. A price that
 * changes gets a new row, so what was used before keeps the price it had.
 */
export const aiPrices = pgTable(
  'ai_prices',
  {
    model: text().notNull(),
    validFrom: timestamp({ withTimezone: true }).notNull(),
    inputMicros: bigint({ mode: 'number' }).notNull(),
    outputMicros: bigint({ mode: 'number' }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.model, table.validFrom] }),
    check('ai_prices_not_negative_check', sql`${table.inputMicros} >= 0 and ${table.outputMicros} >= 0`),
  ],
);
