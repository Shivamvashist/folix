import { describe, expect, it } from 'vitest';

import { suggestSlug } from './slug-messages';

describe('suggestSlug', () => {
  it.each([
    ['Shivam Sharma', 'shivam-sharma'],
    ['José Núñez', 'jose-nunez'],
    ['  Dr.  Shivam  ', 'dr-shivam'],
  ])('turns %s into %s', (name, slug) => {
    expect(suggestSlug(name)).toBe(slug);
  });
});
