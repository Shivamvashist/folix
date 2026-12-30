import { type SQL, sql } from 'drizzle-orm';

/**
 * A sub-select to use as a field. Drizzle leaves the table name off columns in the fields of a query on
 * one table, and `id` would then mean the id of the inner table. One level deeper it keeps the name.
 */
export const toField = <T>(query: SQL) => sql<T>`${query}`;

/** `%` and `_` mean "anything" to the database. Typed by a person they are just characters. */
export function toPattern(search: string): string {
  return `%${search.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}
