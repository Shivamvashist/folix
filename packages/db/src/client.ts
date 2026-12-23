import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

export type DatabasePool = Pool;

/** A connection pool. It connects lazily, so creating one does not need a reachable database. */
export function createPool(connectionString: string): DatabasePool {
  return new Pool({ connectionString, max: 10 });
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
