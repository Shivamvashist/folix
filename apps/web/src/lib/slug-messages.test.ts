import { SLUG_MAX_LENGTH } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { suggestOtherSlugs, suggestSlug } from './slug-messages';

describe('suggestSlug', () => {
  it.each([
    ['Shivam Sharma', 'shivam-sharma'],
    ['José Núñez', 'jose-nunez'],
    ['  Dr.  Shivam  ', 'dr-shivam'],
  ])('turns %s into %s', (name, slug) => {
    expect(suggestSlug(name)).toBe(slug);
  });
});

describe('suggestOtherSlugs', () => {
  it('keeps the address they wanted in every idea', () => {
    const ideas = suggestOtherSlugs('shivam');
    expect(ideas).toHaveLength(3);
    expect(ideas.every((idea) => idea.includes('shivam'))).toBe(true);
  });

  it('leaves out what would be too long to use', () => {
    expect(suggestOtherSlugs('s'.repeat(SLUG_MAX_LENGTH))).toEqual([]);
  });
});
