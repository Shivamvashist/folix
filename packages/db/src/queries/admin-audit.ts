import type { AdminAction, ReportReason } from '@folix/schema';
import { and, desc, eq, or, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { adminAudit, adminNonces } from '../schema/admin';
import type { Executor } from './slugs';

/** Who is behind a change, and why. Every function that changes something for an admin asks for one. */
export type AdminActor = {
  /** `app`, or the id of the key that signed the request. */
  via: string;
  actor: string;
  note: string;
  requestId?: string;
};

type AuditChange = {
  action: AdminAction;
  target: string;
  userId?: string | null;
  reason?: ReportReason | null;
};

/** Writes a change down. Always in the transaction of the change: one is never there without the other. */
export async function writeAudit(tx: Executor, by: AdminActor, change: AuditChange): Promise<void> {
  await tx.insert(adminAudit).values({ ...by, ...change });
}

export type AuditEntry = Omit<typeof adminAudit.$inferSelect, 'requestId'>;

/** A place in a list that is ordered by time and id. The time is text: the database has finer ones than JavaScript. */
export type TimeCursor = { at: string; id: string };

const FIELDS = {
  id: adminAudit.id,
  at: adminAudit.at,
  via: adminAudit.via,
  actor: adminAudit.actor,
  action: adminAudit.action,
  target: adminAudit.target,
  userId: adminAudit.userId,
  reason: adminAudit.reason,
  note: adminAudit.note,
};

/** The log, the latest first. For one account when `userId` is given. */
export async function listAudit(
  db: Database,
  { limit, after, userId }: { limit: number; after?: TimeCursor; userId?: string },
): Promise<{ entries: AuditEntry[]; next: TimeCursor | null }> {
  const rows = await db
    .select({ ...FIELDS, cursorAt: sql<string>`${adminAudit.at}::text` })
    .from(adminAudit)
    .where(
      and(
        userId === undefined ? undefined : or(eq(adminAudit.userId, userId), eq(adminAudit.target, userId)),
        after
          ? sql`(${adminAudit.at}, ${adminAudit.id}) < (${after.at}::timestamptz, ${after.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(desc(adminAudit.at), desc(adminAudit.id))
    .limit(limit + 1);
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    entries: page.map(({ cursorAt: _, ...entry }) => entry),
    next: rows.length > limit && last ? { at: last.cursorAt, id: last.id } : null,
  };
}

/**
 * Uses up a signed request. False when it has been used before: then it is a copy, and must be refused.
 * One statement, so two copies that arrive together cannot both pass.
 */
export async function consumeNonce(db: Database, nonce: string, keepSeconds: number): Promise<boolean> {
  const rows = await db
    .insert(adminNonces)
    .values({ nonce, expiresAt: sql`now() + make_interval(secs => ${keepSeconds}::int)` })
    .onConflictDoNothing()
    .returning({ nonce: adminNonces.nonce });
  return rows.length > 0;
}
