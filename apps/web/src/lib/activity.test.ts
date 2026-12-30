import { describe, expect, it } from 'vitest';

import { addDays, getChartTop, summarisePeriod } from './activity';

describe('summarisePeriod', () => {
  it('compares the range with the days before it', () => {
    expect(summarisePeriod([9, 1, 3, 4, 2], 2)).toEqual({
      values: [4, 2],
      total: 6,
      change: 50,
      best: { index: 0, value: 4 },
    });
  });

  it('claims no change when there is nothing to compare with', () => {
    expect(summarisePeriod([0, 0, 1, 2], 2).change).toBeNull();
  });

  it('has no best day when nothing happened', () => {
    expect(summarisePeriod([1, 1, 0, 0], 2)).toMatchObject({ total: 0, change: -100, best: null });
  });
});

describe('addDays', () => {
  it('adds pages together, and is all zeros without any', () => {
    expect(addDays([[1, 2], [3]], 2)).toEqual([4, 2]);
    expect(addDays([], 2)).toEqual([0, 0]);
  });
});

describe('getChartTop', () => {
  it('is at or above the value, with a whole number in the middle', () => {
    for (const value of [0, 1, 5, 7, 9, 11, 47, 101, 999, 1234]) {
      const top = getChartTop(value);
      expect(top).toBeGreaterThanOrEqual(value);
      expect(Number.isInteger(top / 2)).toBe(true);
    }
    expect(getChartTop(47)).toBe(60);
  });
});
