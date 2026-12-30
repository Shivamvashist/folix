import { describe, expect, it } from 'vitest';

import { parseAdminKeys } from '@/lib/admin-keys';

const A = 'a'.repeat(43);
const B = 'b'.repeat(43);

describe('parseAdminKeys', () => {
  it('reads one key and more', () => {
    expect(parseAdminKeys(`panel-1:full:${A}, charts:read:${B}`)).toEqual([
      { id: 'panel-1', scope: 'full', publicKey: A },
      { id: 'charts', scope: 'read', publicKey: B },
    ]);
  });

  it.each([
    ['nothing', ''],
    ['no scope', `panel:${A}`],
    ['another scope', `panel:admin:${A}`],
    ['a short key', `panel:full:${A.slice(1)}`],
    ['a private key', `panel:full:${'a'.repeat(64)}`],
    ['the name the app uses', `app:full:${A}`],
    ['one id twice', `panel:full:${A},panel:read:${B}`],
    ['one key twice, with two scopes', `panel:full:${A},charts:read:${A}`],
    ['one good and one bad', `panel:full:${A},charts:read`],
    ['a comma at the end', `panel:full:${A},`],
  ])('refuses all of it with %s', (_, value) => {
    expect(parseAdminKeys(value)).toBeNull();
  });
});
