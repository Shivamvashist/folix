import { describe, expect, it } from 'vitest';

import { toLookupSlug } from './slug-param';

describe('toLookupSlug', () => {
  it('reads an address, whatever its case', () => {
    expect(toLookupSlug('Shivam')).toBe('shivam');
    expect(toLookupSlug('shivam%2Dv')).toBe('shivam-v');
  });

  it.each(['%ff', '%', 'a/b', '..', '<script>', '', 'a b'])('refuses %s', (raw) => {
    expect(toLookupSlug(raw)).toBeNull();
  });
});
