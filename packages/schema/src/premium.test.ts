import { describe, expect, it } from 'vitest';

import { FREE_LIMITS, getLimits, isPremiumTemplate, PREMIUM_LIMITS, PREMIUM_TEMPLATE_IDS } from './premium';
import { DEFAULT_TEMPLATE_ID, RELEASED_TEMPLATE_IDS } from './theme-options';

describe('what is premium', () => {
  it('never locks the template every page can fall back to', () => {
    expect(isPremiumTemplate(DEFAULT_TEMPLATE_ID)).toBe(false);
  });

  it('only names templates people can see, and leaves more of them free than not', () => {
    for (const id of PREMIUM_TEMPLATE_IDS) expect(RELEASED_TEMPLATE_IDS).toContain(id);
    expect(PREMIUM_TEMPLATE_IDS.length).toBeLessThan(RELEASED_TEMPLATE_IDS.length / 2);
  });

  it('gives a pass more of everything', () => {
    expect(getLimits(false)).toBe(FREE_LIMITS);
    expect(getLimits(true)).toBe(PREMIUM_LIMITS);
    expect(PREMIUM_LIMITS.portfolios).toBeGreaterThan(FREE_LIMITS.portfolios);
    expect(PREMIUM_LIMITS.statsDays).toBeGreaterThan(FREE_LIMITS.statsDays);
  });
});
