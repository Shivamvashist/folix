import 'server-only';

import {
  type AuditEntry,
  findUserRecord,
  getAiUseOf,
  listAudit,
  listPagesOfUser,
  listPasses,
  findPremiumEnd,
  listSignInMethods,
  listUsers,
  type UserFilter,
  type UserRecord,
} from '@folix/db';

import { AdminError } from '@/server/admin/admin-error';
import { readCursor, writeCursor } from '@/server/admin/cursor';
import { db } from '@/server/db';

/** Accounts, their pages and what admins did, as the admin panel shows them. */

const HISTORY_LENGTH = 20;

type PageQuery = { cursor?: string; limit: number };

const toUser = ({ bannedAt, banReason, createdAt, ...user }: UserRecord) => ({
  ...user,
  createdAt: createdAt.toISOString(),
  ban: bannedAt && banReason ? { at: bannedAt.toISOString(), reason: banReason } : null,
});

const toEntry = (entry: AuditEntry) => ({ ...entry, at: entry.at.toISOString() });

export async function listUsersAnswer({
  cursor,
  ...query
}: PageQuery & { search: string; filter: UserFilter }) {
  const { users, next } = await listUsers(db, { ...query, after: readCursor(cursor) });
  return { users: users.map(toUser), nextCursor: writeCursor(next) };
}

export async function getUserAnswer(userId: string) {
  const user = await findUserRecord(db, userId);
  if (!user) throw new AdminError('notFound', 'There is no account with that id.');
  const [signInMethods, ai, pages, history, passes, premiumEnd] = await Promise.all([
    listSignInMethods(db, userId),
    getAiUseOf(db, userId),
    listPagesOfUser(db, userId),
    listAudit(db, { userId, limit: HISTORY_LENGTH }),
    listPasses(db, userId),
    findPremiumEnd(db, userId),
  ]);
  return {
    ...toUser(user),
    signInMethods,
    ai,
    premium: {
      endsAt: premiumEnd?.toISOString() ?? null,
      passes: passes.map((pass) => ({
        ...pass,
        startsAt: pass.startsAt.toISOString(),
        endsAt: pass.endsAt.toISOString(),
        endedEarlyAt: pass.endedEarlyAt?.toISOString() ?? null,
      })),
    },
    pageList: pages.map(({ takenDownAt, takedownReason, ...page }) => ({
      ...page,
      isVisible: page.status === 'published' && user.bannedAt === null,
      createdAt: page.createdAt.toISOString(),
      updatedAt: page.updatedAt.toISOString(),
      publishedAt: page.publishedAt?.toISOString() ?? null,
      takedown:
        page.status === 'takenDown'
          ? { at: takenDownAt?.toISOString() ?? null, reason: takedownReason }
          : null,
    })),
    history: history.entries.map(toEntry),
  };
}

export async function listAuditAnswer({ cursor, limit }: PageQuery) {
  const { entries, next } = await listAudit(db, { limit, after: readCursor(cursor) });
  return { entries: entries.map(toEntry), nextCursor: writeCursor(next) };
}
