import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { portfolios } from './portfolios';

/** `pending` until the domain is proven to be theirs and points here. */
export const DOMAIN_STATUSES = ['pending', 'live'] as const;
export type DomainStatus = (typeof DOMAIN_STATUSES)[number];

/**
 * A person's own domain for one portfolio. Several accounts can ask for the same name, because asking
 * proves nothing. Only one can have it live: the one whose proof is in the domain's own settings.
 */
export const customDomains = pgTable(
  'custom_domains',
  {
    id: uuid().primaryKey().defaultRandom(),
    portfolioId: uuid()
      .notNull()
      .unique()
      .references(() => portfolios.id, { onDelete: 'cascade' }),
    /** Lower case, in the form the network uses (punycode), without "www.", which leads to it. */
    hostname: text().notNull(),
    status: text().$type<DomainStatus>().notNull().default('pending'),
    liveAt: timestamp({ withTimezone: true }),
    checkedAt: timestamp({ withTimezone: true }),
    /** When we asked the service that hosts us to answer for it. Only such a name is ever taken off there. */
    heldAt: timestamp({ withTimezone: true }),
    /** Since when a live one has not led here, at every look. Null while it does. */
    brokenSince: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('custom_domains_live_hostname_idx')
      .on(table.hostname)
      .where(sql`${table.status} = 'live'`),
    index('custom_domains_hostname_idx').on(table.hostname),
    check('custom_domains_status_check', sql`${table.status} in ('pending', 'live')`),
  ],
);
