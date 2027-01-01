import { describe, expect, it } from 'vitest';

import { waitlistInputSchema } from './waitlist';
import { findWaitlistErrors, WAITLIST_LIMITS, WAITLIST_PRICES } from './waitlist-rules';

const draft = { name: 'Shivam', email: 'hello@example.com', price: null, feedback: '', trap: '' };

describe('the waitlist form', () => {
  it('keeps no answer and nothing at all apart', () => {
    expect(waitlistInputSchema.parse(draft).price).toBeNull();
    expect(waitlistInputSchema.parse({ ...draft, price: 0 }).price).toBe(0);
    const { price: _price, ...without } = draft;
    expect(waitlistInputSchema.safeParse(without).success).toBe(false);
  });

  it.each([-1, 1001, 2.5, Number.NaN, '20'])('refuses %s as a price', (price) => {
    expect(waitlistInputSchema.safeParse({ ...draft, price }).success).toBe(false);
  });

  it('puts one address in one form', () => {
    expect(waitlistInputSchema.parse({ ...draft, email: '  Hello@Example.COM ' }).email).toBe(
      'hello@example.com',
    );
  });

  it('says the same in the browser as on the server', () => {
    const cases = [
      {},
      { name: '  ' },
      { name: 'x'.repeat(WAITLIST_LIMITS.nameMax + 1) },
      { email: '' },
      { email: 'nobody' },
      { email: 'a@b' },
      { email: `${'x'.repeat(WAITLIST_LIMITS.emailMax)}@example.com` },
      { feedback: 'x'.repeat(WAITLIST_LIMITS.feedbackMax) },
      { feedback: 'x'.repeat(WAITLIST_LIMITS.feedbackMax + 1) },
    ];
    for (const change of cases) {
      const input = { ...draft, ...change };
      const result = waitlistInputSchema.safeParse(input);
      const fromServer = Object.fromEntries(
        (result.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]),
      );
      expect(findWaitlistErrors(input)).toEqual(fromServer);
    }
  });
});

describe('the prices to choose from', () => {
  it('rise from nothing to the highest, each of them once', () => {
    expect(WAITLIST_PRICES[0]).toBe(0);
    expect(WAITLIST_PRICES.at(-1)).toBe(WAITLIST_LIMITS.priceMax);
    expect(WAITLIST_PRICES).toEqual([...new Set(WAITLIST_PRICES)].sort((a, b) => a - b));
  });
});
