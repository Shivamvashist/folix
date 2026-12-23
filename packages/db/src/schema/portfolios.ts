import type { PortfolioContent, TemplateId, Theme } from '@folix/schema';
import { sql } from 'drizzle-orm';
import { boolean, check, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth';

/** What the public sees: content, template and theme frozen together at publish time. */
export type PublishedSnapshot = {
  content: PortfolioContent;
  templateId: TemplateId;
  theme: Theme;
};

export const PORTFOLIO_STATUSES = ['draft', 'published', 'unpublished', 'takenDown'] as const;
export type PortfolioStatus = (typeof PORTFOLIO_STATUSES)[number];

/**
 * A portfolio. Edits change `draftContent`, `templateId` and `theme`. The public page reads
 * only `publishedSnapshot`, which changes when the owner publishes.
 *
 * JSONB columns are validated with the schemas from @folix/schema on every write.
 */
export const portfolios = pgTable(
  'portfolios',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Null until the owner claims one. Unique across all portfolios. */
    slug: text().unique(),
    targetRole: text(),
    templateId: text().$type<TemplateId>().notNull(),
    theme: jsonb().$type<Theme>().notNull(),
    draftContent: jsonb().$type<PortfolioContent>().notNull(),
    publishedSnapshot: jsonb().$type<PublishedSnapshot>(),
    status: text().$type<PortfolioStatus>().notNull().default('draft'),
    publishedAt: timestamp({ withTimezone: true }),
    isSearchHidden: boolean().notNull().default(false),
    /** Whether visitors see a "Send a message" button on the public page. */
    acceptsMessages: boolean().notNull().default(true),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('portfolios_user_id_idx').on(table.userId),
    check(
      'portfolios_status_check',
      sql`${table.status} in ('draft', 'published', 'unpublished', 'takenDown')`,
    ),
  ],
);

export type PortfolioRow = typeof portfolios.$inferSelect;
