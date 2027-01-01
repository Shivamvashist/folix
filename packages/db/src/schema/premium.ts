import {
  PASS_IDS,
  PASS_SOURCES,
  type PassId,
  type PassSource,
  PREMIUM_FEATURES,
  PREMIUM_PLACES,
  PREMIUM_STEPS,
  type PremiumFeature,
  type PremiumPlace,
  type PremiumStep,
} from '@folix/schema';
import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth';

const toList = (values: readonly string[]) => sql.raw(values.map((value) => `'${value}'`).join(', '));

/**
 * The passes of an account. Premium is running while one of them is, which is worked out from the time, so
 * nothing has to happen when one ends. A new one starts where the last one stops. Rows are never removed.
 */
export const premiumPasses = pgTable(
  'premium_passes',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    pass: text().$type<PassId>().notNull(),
    source: text().$type<PassSource>().notNull(),
    /** What it was given for, such as the id of a payment. The same one never counts twice. */
    reference: text().unique(),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    /** Taken back before its time. */
    endedEarlyAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('premium_passes_user_id_idx').on(table.userId),
    check('premium_passes_pass_check', sql`${table.pass} in (${toList(PASS_IDS)})`),
    check('premium_passes_source_check', sql`${table.source} in (${toList(PASS_SOURCES)})`),
    check('premium_passes_order_check', sql`${table.endsAt} > ${table.startsAt}`),
  ],
);

/** Each time an account met something premium: what, where, and how far it went. Kept for 13 months. */
export const premiumEvents = pgTable(
  'premium_events',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    feature: text().$type<PremiumFeature>(),
    place: text().$type<PremiumPlace>().notNull(),
    step: text().$type<PremiumStep>().notNull(),
    /** The template that was picked, or the pass that was wanted. */
    detail: text(),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('premium_events_at_idx').on(table.at),
    index('premium_events_user_id_idx').on(table.userId),
    check('premium_events_feature_check', sql`${table.feature} in (${toList(PREMIUM_FEATURES)})`),
    check('premium_events_place_check', sql`${table.place} in (${toList(PREMIUM_PLACES)})`),
    check('premium_events_step_check', sql`${table.step} in (${toList(PREMIUM_STEPS)})`),
  ],
);
