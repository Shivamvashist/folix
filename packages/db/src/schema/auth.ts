import { sql } from 'drizzle-orm';
import { boolean, check, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

import type { ReportReason } from './report-reasons';

/**
 * Tables owned by the auth library (Better Auth). Their columns follow its core schema:
 * change them only together with the auth configuration in apps/web/src/server/auth.
 *
 * Column names are written in camelCase and stored as snake_case (drizzle `casing`).
 */

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const users = pgTable(
  'users',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    /**
     * Ours, not the auth library's, which is not told about it: no sign-up or profile request
     * can set it. Granted only with `pnpm admin:grant`.
     */
    role: text().$type<UserRole>().notNull().default('user'),
    /**
     * Set while the account is banned: it cannot sign in, and none of its pages can be visited. Nothing
     * else about it changes, so lifting the ban brings everything back as it was.
     */
    bannedAt: timestamp({ withTimezone: true }),
    banReason: text().$type<ReportReason>(),
    ...timestamps,
  },
  (table) => [
    index('users_created_at_idx').on(table.createdAt),
    check('users_role_check', sql`${table.role} in ('user', 'admin')`),
    check(
      'users_ban_reason_check',
      sql`${table.banReason} in ('spam', 'impersonation', 'scam', 'offensive', 'other')`,
    ),
    check('users_ban_check', sql`(${table.bannedAt} is null) = (${table.banReason} is null)`),
    // Nobody can lock the owner out: the role has to be taken away first.
    check('users_admin_not_banned_check', sql`${table.role} <> 'admin' or ${table.bannedAt} is null`),
  ],
);

export const sessions = pgTable(
  'sessions',
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: text().notNull().unique(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ipAddress: text(),
    userAgent: text(),
    ...timestamps,
  },
  (table) => [index('sessions_user_id_idx').on(table.userId)],
);

export const accounts = pgTable(
  'accounts',
  {
    id: text().primaryKey(),
    userId: text()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    accountId: text().notNull(),
    providerId: text().notNull(),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    ...timestamps,
  },
  (table) => [index('accounts_user_id_idx').on(table.userId)],
);

export const verifications = pgTable(
  'verifications',
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [index('verifications_identifier_idx').on(table.identifier)],
);
