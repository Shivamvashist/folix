import { type AdminAction, DEFAULT_TEMPLATE_ID, type TemplateId } from '@folix/schema';
import { sql } from 'drizzle-orm';
import { boolean, check, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import type { ReportReason } from './report-reasons';

/**
 * Which templates can be used. A template without a row is on. The one every page falls back to can
 * never be switched off, or a page could be left with nothing to wear.
 */
export const templateSettings = pgTable(
  'template_settings',
  {
    templateId: text().$type<TemplateId>().primaryKey(),
    isLive: boolean().notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'template_settings_fallback_check',
      sql`${table.isLive} or ${table.templateId} <> ${sql.raw(`'${DEFAULT_TEMPLATE_ID}'`)}`,
    ),
  ],
);

/**
 * Everything an admin changed, in the same transaction as the change. The database refuses to change or
 * remove a row (migration 0007). It names accounts and pages by id, never by email.
 */
export const adminAudit = pgTable(
  'admin_audit',
  {
    id: uuid().primaryKey().defaultRandom(),
    at: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** `app` for the moderation page of Folix itself, otherwise the id of the key that signed. */
    via: text().notNull(),
    /** Who pressed the button: an account id here, or whoever the admin panel says it was. */
    actor: text().notNull(),
    action: text().$type<AdminAction>().notNull(),
    /** What was changed: an account, a page, a template or a model. */
    target: text().notNull(),
    /** The account it was about, when there is one. No foreign key: the log outlives the account. */
    userId: text(),
    reason: text().$type<ReportReason>(),
    note: text().notNull().default(''),
    requestId: text(),
  },
  (table) => [
    index('admin_audit_at_idx').on(table.at, table.id),
    index('admin_audit_user_id_idx').on(table.userId),
  ],
);

/** Signed requests that have been used. Each one works once. */
export const adminNonces = pgTable(
  'admin_nonces',
  {
    nonce: text().primaryKey(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [index('admin_nonces_expires_at_idx').on(table.expiresAt)],
);
