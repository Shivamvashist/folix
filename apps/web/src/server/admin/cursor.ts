import 'server-only';

import type { TimeCursor } from '@folix/db';

import { AdminError } from '@/server/admin/admin-error';

/** A time as the database writes it: `2026-12-30 10:00:00.123456+00`. */
const DATABASE_TIME = /^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d)(\.\d{1,6})?([+-]\d\d)(:\d\d)?$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The same time as the contract has it, or null when it is not one. */
export function toInstant(databaseTime: string): string | null {
  const parts = DATABASE_TIME.exec(databaseTime);
  if (!parts) return null;
  const [, day, time, fraction = '', hours, minutes = ':00'] = parts;
  const ms = Date.parse(`${day}T${time}${fraction.slice(0, 4)}${hours}${minutes}`);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** Where the next page starts. The panel hands it back as it is. */
export function writeCursor(cursor: TimeCursor | null): string | null {
  return cursor && Buffer.from(`${cursor.at}|${cursor.id}`).toString('base64url');
}

export function readCursor(value: string | undefined): TimeCursor | undefined {
  if (value === undefined) return undefined;
  const [at = '', id = '', ...rest] = Buffer.from(value, 'base64url').toString('utf8').split('|');
  if (rest.length > 0 || !ID.test(id) || toInstant(at) === null) {
    throw new AdminError('validation', 'That cursor is not one of ours.');
  }
  return { at, id };
}
