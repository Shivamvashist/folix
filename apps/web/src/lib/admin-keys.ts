import { ADMIN_HEADER_PATTERNS } from '@folix/schema/admin-signature';

export type AdminScope = 'read' | 'full';
export type AdminKey = { id: string; scope: AdminScope; publicKey: string };

/** 32 bytes in base64url. A private key is longer as our script prints it, so it is refused here. */
const PUBLIC_KEY = /^[A-Za-z0-9_-]{43}$/;

/**
 * Reads `ADMIN_API_KEYS`: `id:scope:publicKey`, with commas between keys. Null when anything in it is
 * wrong. One bad key must stop the start, not be left out quietly.
 */
export function parseAdminKeys(value: string): AdminKey[] | null {
  const keys: AdminKey[] = [];
  for (const entry of value.split(',')) {
    const [id = '', scope, publicKey = '', ...rest] = entry.trim().split(':');
    if (rest.length > 0 || !ADMIN_HEADER_PATTERNS.key.test(id) || !PUBLIC_KEY.test(publicKey)) return null;
    // The log says `app` for what was done inside Folix itself.
    if (id === 'app' || (scope !== 'read' && scope !== 'full')) return null;
    if (keys.some((key) => key.id === id || key.publicKey === publicKey)) return null;
    keys.push({ id, scope, publicKey });
  }
  return keys;
}
