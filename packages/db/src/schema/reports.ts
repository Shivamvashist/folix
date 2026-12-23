import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { portfolios } from './portfolios';

export const REPORT_REASONS = ['spam', 'impersonation', 'scam', 'offensive', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_STATUSES = ['open', 'reviewed', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/**
 * A visitor's report about a public page. No reporter identity is stored: not their IP, not
 * an account. Reviewing is done by hand for now (docs/planning/STATUS.md explains how).
 */
export const reports = pgTable(
  'reports',
  {
    id: uuid().primaryKey().defaultRandom(),
    portfolioId: uuid()
      .notNull()
      .references(() => portfolios.id, { onDelete: 'cascade' }),
    /** The address the visitor reported, kept in case the portfolio changes it later. */
    slug: text().notNull(),
    reason: text().$type<ReportReason>().notNull(),
    details: text().notNull().default(''),
    status: text().$type<ReportStatus>().notNull().default('open'),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('reports_portfolio_id_idx').on(table.portfolioId),
    index('reports_status_idx').on(table.status),
    check(
      'reports_reason_check',
      sql`${table.reason} in ('spam', 'impersonation', 'scam', 'offensive', 'other')`,
    ),
    check('reports_status_check', sql`${table.status} in ('open', 'reviewed', 'dismissed')`),
  ],
);
