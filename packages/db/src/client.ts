import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

export type DatabasePool = Pool;

/**
 * A connection pool. It connects lazily, so creating one does not need a reachable database.
 *
 * Idle connections close after a few seconds: a serverless instance that is about to sleep must
 * not leave them open, and Neon closes them itself when the database scales to zero.
 */
export function createPool(connectionString: string): DatabasePool {
  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 5_000,
    // Long enough for a sleeping Neon database to wake, short enough not to hang a request.
    connectionTimeoutMillis: 15_000,
    // A lost connection fails instead of holding the page. Not `statement_timeout`: Neon's
    // pooled connections refuse it.
    query_timeout: 20_000,
  });
  // The server can drop an idle connection at any time. The pool replaces it on the next query,
  // but without a listener Node treats the event as a crash.
  pool.on('error', (error) => {
    console.error('[db] an idle connection was closed', error.message);
  });
  return pool;
}

/**
 * Creates the database client. The package never reads environment variables:
 * the app validates its env and passes the connection string (or a pool) in.
 *
 * Pass a pool to reuse connections across development reloads. The client itself is cheap
 * and should be rebuilt on each reload: it caches column names from the schema, so a client
 * kept from before a schema change would not know the new columns.
 */
export function createDb(source: string | DatabasePool) {
  const pool = typeof source === 'string' ? createPool(source) : source;
  return drizzle({ client: pool, schema, casing: 'snake_case' });
}

export type Database = ReturnType<typeof createDb>;
