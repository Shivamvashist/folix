import { describe, expect, it } from 'vitest';

import { getNovelty } from './visitor-novelty';

describe('who counts as new', () => {
  it.each([
    [null, 'ever'],
    ['something else', 'ever'],
    ['2026-12-31', 'month'],
    ['2026-01-02', 'month'],
    ['2027-01-01', 'day'],
    ['2027-01-02', null],
    ['2027-02-01', null],
  ] as const)('last counted on %s', (last, expected) => {
    expect(getNovelty(last, '2027-01-02')).toBe(expected);
  });
});
