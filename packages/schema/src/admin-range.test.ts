import { describe, expect, it } from 'vitest';

import { countDays, getPreviousRange, listBuckets, resolveRange, toBucket } from './admin-range';

const now = new Date('2026-12-30T22:30:00Z');

describe('resolveRange', () => {
  it('is the last 28 days unless said otherwise', () => {
    const range = resolveRange({}, now);
    expect(range).toEqual({ from: '2026-12-03', to: '2026-12-30', interval: 'day' });
    expect(range && countDays(range.from, range.to)).toBe(28);
  });

  it('never ends after today, also for somebody whose tomorrow has begun', () => {
    expect(resolveRange({ from: '2026-12-31', to: '2026-12-31' }, now)).toMatchObject({
      from: '2026-12-30',
      to: '2026-12-30',
    });
  });

  it('refuses one that is the wrong way round or too long', () => {
    expect(resolveRange({ from: '2026-12-10', to: '2026-12-01' }, now)).toBeNull();
    expect(resolveRange({ from: '2024-01-01' }, now)).toBeNull();
  });

  it('takes longer steps for a longer window', () => {
    expect(resolveRange({ from: '2026-07-01' }, now)?.interval).toBe('week');
    expect(resolveRange({ from: '2026-01-01' }, now)?.interval).toBe('month');
    expect(resolveRange({ from: '2026-01-01', interval: 'day' }, now)?.interval).toBe('day');
  });
});

describe('buckets', () => {
  it('start weeks on Monday and months on the first', () => {
    expect(toBucket('2026-12-30', 'week')).toBe('2026-12-28');
    expect(toBucket('2026-12-27', 'week')).toBe('2026-12-21');
    expect(toBucket('2027-01-01', 'week')).toBe('2026-12-28');
    expect(toBucket('2026-12-30', 'month')).toBe('2026-12-01');
  });

  it('leave no holes, over a leap day and a new year', () => {
    expect(listBuckets({ from: '2028-02-28', to: '2028-03-01', interval: 'day' })).toEqual([
      '2028-02-28',
      '2028-02-29',
      '2028-03-01',
    ]);
    expect(listBuckets({ from: '2026-12-15', to: '2027-01-02', interval: 'month' })).toEqual([
      '2026-12-01',
      '2027-01-01',
    ]);
  });

  it('compares with the window right before', () => {
    expect(getPreviousRange({ from: '2026-12-03', to: '2026-12-30', interval: 'day' })).toMatchObject({
      from: '2026-11-05',
      to: '2026-12-02',
    });
  });
});
