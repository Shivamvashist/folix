import type { PortfolioContent, TemplateId, Theme } from '@folix/schema';
import { sql } from 'drizzle-orm';
import { boolean, check, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { users } from './auth';
import type { ReportReason } from './report-reasons';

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
    /** Set while `status` is `takenDown`. The snapshot is kept, so a mistake can be put back. */
    takenDownAt: timestamp({ withTimezone: true }),
    takedownReason: text().$type<ReportReason>(),
    isSearchHidden: boolean().notNull().default(false),
    /** Edits to a live page go live by themselves, once its owner pauses or leaves the editor. */
    autoPublishes: boolean().notNull().default(false),
    /** Whether visitors see a "Send a message" button on the public page. */
    acceptsMessages: boolean().notNull().default(true),
    /** No "Made with Folix" under the page. Counts only while premium is running. */
    hidesBadge: boolean().notNull().default(false),
    /** The page also lives at its slug in front of our own domain. Counts only while premium is running. */
    usesSubdomain: boolean().notNull().default(false),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('portfolios_user_id_idx').on(table.userId),
    check(
      'portfolios_status_check',
      sql`${table.status} in ('draft', 'published', 'unpublished', 'takenDown')`,
    ),
    check(
      'portfolios_takedown_reason_check',
      sql`${table.takedownReason} in ('spam', 'impersonation', 'scam', 'offensive', 'other')`,
    ),
  ],
);

export type PortfolioRow = typeof portfolios.$inferSelect;
