import { sql } from 'drizzle-orm';
import { check, index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth';

/** What a model was asked to do. */
export const AI_FEATURES = ['readCv'] as const;
export type AiFeature = (typeof AI_FEATURES)[number];

/** `invalid`: it answered, but not in the shape that was asked for. */
export const AI_OUTCOMES = ['ok', 'invalid', 'timeout', 'failed'] as const;
export type AiOutcome = (typeof AI_OUTCOMES)[number];

/** One row for each call to a model: how much it used and how it went, never what was in it. */
export const aiUsage = pgTable(
  'ai_usage',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Null once the account is deleted. The numbers stay, with nobody attached. */
    userId: text().references(() => users.id, { onDelete: 'set null' }),
    feature: text().$type<AiFeature>().notNull(),
    model: text().notNull(),
    inputTokens: integer().notNull(),
    outputTokens: integer().notNull(),
    durationMs: integer().notNull(),
    outcome: text().$type<AiOutcome>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('ai_usage_created_at_idx').on(table.createdAt),
    index('ai_usage_user_id_idx').on(table.userId),
    check('ai_usage_feature_check', sql`${table.feature} in ('readCv')`),
    check('ai_usage_outcome_check', sql`${table.outcome} in ('ok', 'invalid', 'timeout', 'failed')`),
  ],
);
