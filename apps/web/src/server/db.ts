import 'server-only';

import { attachDatabasePool } from '@vercel/functions';
import { createDb, createPool, type Database, type DatabasePool } from '@folix/db';

import { env } from '@/env';

// Next.js reloads modules in development. Keeping the pool on globalThis stops every reload
// from opening new connections. The client is rebuilt on each reload, so a schema change
// (a new column) is picked up without restarting the server.
const globalForDb = globalThis as typeof globalThis & { folixPool?: DatabasePool };

const pool = globalForDb.folixPool ?? createPool(env.DATABASE_URL);
if (env.NODE_ENV !== 'production') globalForDb.folixPool = pool;
// On Vercel, lets idle connections close before an instance is suspended, so they do not pile up
// on the database. Does nothing anywhere else.
if (env.NODE_ENV === 'production') attachDatabasePool(pool);

export const db: Database = createDb(pool);
