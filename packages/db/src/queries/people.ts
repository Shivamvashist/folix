import type { ReportReason } from '@folix/schema';
import type { USER_FILTERS } from '@folix/schema/admin';
import { and, asc, desc, eq, type SQL, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { accounts, type UserRole, users } from '../schema/auth';
import { messages, portfolioViews } from '../schema/engagement';
import { portfolios } from '../schema/portfolios';
import { reports } from '../schema/reports';
import { userDays } from '../schema/usage';
import type { TimeCursor } from './admin-audit';
import { toField, toPattern } from './search';

/**
 * Accounts as the admin panel sees them. Never a session, a network address, a key of a provider, or
 * anything somebody wrote in a message or a portfolio besides the name on it.
 */

const pagesWhere = (condition: SQL) =>
  toField<number>(
    sql`(select count(*)::int from ${portfolios} where ${portfolios.userId} = ${users.id} and ${condition})`,
  );

const USER_FIELDS = {
  id: users.id,
  name: users.name,
  email: users.email,
  image: users.image,
  role: users.role,
  createdAt: users.createdAt,
  bannedAt: users.bannedAt,
  banReason: users.banReason,
  lastActiveDay: toField<string | null>(sql`(
    select max(${userDays.day})::text from ${userDays} where ${userDays.userId} = ${users.id}
  )`),
  pages: pagesWhere(sql`true`),
  livePages: sql<number>`case when ${users.bannedAt} is null
    then ${pagesWhere(sql`${portfolios.status} = 'published'`)} else 0 end`,
};

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  createdAt: Date;
  bannedAt: Date | null;
  banReason: ReportReason | null;
  lastActiveDay: string | null;
  pages: number;
  livePages: number;
};

export type UserFilter = (typeof USER_FILTERS)[number];

const FILTERS: Record<UserFilter, SQL | undefined> = {
  all: undefined,
  banned: sql`${users.bannedAt} is not null`,
  takenDown: sql`exists (
    select 1 from ${portfolios} where ${portfolios.userId} = ${users.id} and ${portfolios.status} = 'takenDown'
  )`,
  admin: sql`${users.role} = 'admin'`,
};

/** Accounts, the newest first. The search looks at the name, the email, the id and the addresses of pages. */
export async function listUsers(
  db: Database,
  { search, filter, limit, after }: { search: string; filter: UserFilter; limit: number; after?: TimeCursor },
): Promise<{ users: UserRecord[]; next: TimeCursor | null }> {
  const pattern = toPattern(search);
  const rows = await db
    .select({ ...USER_FIELDS, cursorAt: sql<string>`${users.createdAt}::text` })
    .from(users)
    .where(
      and(
        FILTERS[filter],
        search === ''
          ? undefined
          : sql`(${users.name} ilike ${pattern} or ${users.email} ilike ${pattern} or ${users.id} = ${search}
              or exists (
                select 1 from ${portfolios}
                where ${portfolios.userId} = ${users.id} and ${portfolios.slug} ilike ${pattern}
              ))`,
        after ? sql`(${users.createdAt}, ${users.id}) < (${after.at}::timestamptz, ${after.id})` : undefined,
      ),
    )
    .orderBy(desc(users.createdAt), desc(users.id))
    .limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    users: page.map(({ cursorAt: _, ...user }) => user),
    next: rows.length > limit && last ? { at: last.cursorAt, id: last.id } : null,
  };
}

export async function findUserRecord(db: Database, userId: string): Promise<UserRecord | null> {
  const [row] = await db.select(USER_FIELDS).from(users).where(eq(users.id, userId));
  return row ?? null;
}

/** The names of the providers an account is connected to. */
export async function listSignInMethods(db: Database, userId: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({ provider: accounts.providerId })
    .from(accounts)
    .where(eq(accounts.userId, userId))
    .orderBy(accounts.providerId);
  return rows.map((row) => row.provider);
}

/** The pages of one account, with how they are doing. */
export async function listPagesOfUser(db: Database, userId: string) {
  const countOf = (table: SQL, condition: SQL) =>
    toField<number>(sql`(select count(*)::int from ${table} where ${condition})`);
  return db
    .select({
      id: portfolios.id,
      slug: portfolios.slug,
      name: sql<string | null>`coalesce(${portfolios.publishedSnapshot} -> 'content' -> 'basics' ->> 'name',
        ${portfolios.draftContent} -> 'basics' ->> 'name')`,
      templateId: portfolios.templateId,
      status: portfolios.status,
      createdAt: portfolios.createdAt,
      updatedAt: portfolios.updatedAt,
      publishedAt: portfolios.publishedAt,
      takenDownAt: portfolios.takenDownAt,
      takedownReason: portfolios.takedownReason,
      canBeRestored: sql<boolean>`${portfolios.status} = 'takenDown'
        and ${portfolios.publishedSnapshot} is not null and ${portfolios.slug} is not null`,
      views: toField<number>(sql`(
        select coalesce(sum(${portfolioViews.views}), 0)::float8 from ${portfolioViews}
        where ${portfolioViews.portfolioId} = ${portfolios.id}
      )`),
      messages: countOf(sql`${messages}`, sql`${messages.portfolioId} = ${portfolios.id}`),
      openReports: countOf(
        sql`${reports}`,
        sql`${reports.portfolioId} = ${portfolios.id} and ${reports.status} = 'open'`,
      ),
    })
    .from(portfolios)
    .where(eq(portfolios.userId, userId))
    .orderBy(asc(portfolios.createdAt), portfolios.id);
}
