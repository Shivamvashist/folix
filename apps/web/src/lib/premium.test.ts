import { describe, expect, it } from 'vitest';

import { FREE_ACCESS, getDaysLeft, isEndingSoon, toAccess } from './premium';

const NOW = new Date('2027-01-01T12:00:00Z');
const inHours = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000);
const daysLeft = (hours: number) => getDaysLeft(toAccess(inHours(hours), NOW), NOW.getTime());

describe('access', () => {
  it('is free without a pass, and after one', () => {
    expect(toAccess(null, NOW)).toEqual(FREE_ACCESS);
    expect(toAccess(inHours(-1), NOW).isPremium).toBe(false);
    expect(toAccess(NOW, NOW).isPremium).toBe(false);
    expect(toAccess(inHours(1), NOW).isPremium).toBe(true);
  });

  it('counts the day that has begun, and never says none are left while it runs', () => {
    expect(daysLeft(1)).toBe(1);
    expect(daysLeft(25)).toBe(2);
    expect(daysLeft(-1)).toBeNull();
  });

  it('speaks up in the last week only', () => {
    expect(isEndingSoon(daysLeft(24 * 7))).toBe(true);
    expect(isEndingSoon(daysLeft(24 * 8))).toBe(false);
    expect(isEndingSoon(null)).toBe(false);
  });
});
