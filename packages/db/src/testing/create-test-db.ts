import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

import { PGlite } from '@electric-sql/pglite';
import { createStarterContent, DEFAULT_TEMPLATE_ID, DEFAULT_THEME } from '@folix/schema';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import type { Database } from '../client';
import * as schema from '../schema';

/**
 * A real Postgres inside the test process, with every migration applied. It has one connection,
 * so it proves rules and queries, not what happens when two requests race.
 */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle({ client, schema, casing: 'snake_case' });
  await migrate(db, { migrationsFolder: resolve(import.meta.dirname, '../../migrations') });
  // Same query builder as in production; only the driver underneath differs.
  return { db: db as unknown as Database, close: () => client.close() };
}

/** Somebody who changes something in a test. */
export const ADMIN = { via: 'test', actor: 'an-admin', note: 'A test' };

export async function addUser(db: Database, email = `${randomUUID()}@example.com`): Promise<string> {
  const id = randomUUID();
  await db.insert(schema.users).values({ id, name: 'Shivam', email });
  return id;
}

/** What a new portfolio is made of. */
export function newPortfolio(userId: string) {
  return {
    portfolioId: randomUUID(),
    userId,
    maxPerUser: 2,
    templateId: DEFAULT_TEMPLATE_ID,
    theme: DEFAULT_THEME,
    content: createStarterContent({ name: 'Shivam', email: '' }),
  };
}
