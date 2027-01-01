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

  it.each([
    '1<hello@example.com>',
    '"Shivam" <hello@example.com>',
    'hello@example.com,other@example.com',
    'hello@example.com\nBcc: other@example.com',
    '=cmd@example.com',
    '+1@example.com',
    '-1@example.com',
    'a..b@example.com',
    'a@example',
    'a@-example.com',
    'a@127.0.0.1',
    'a@exam ple.com',
    'a@example.com?bcc=other@example.com',
  ])('refuses the address %s', (email) => {
    expect(waitlistInputSchema.safeParse({ ...draft, email }).success).toBe(false);
  });

  it.each(['shivam.v+folix@mail.example.co.in', "o'neil@example.com", '9_a-b@xn--e1afmkfd.xn--p1ai'])(
    'takes the address %s',
    (email) => {
      expect(waitlistInputSchema.safeParse({ ...draft, email }).success).toBe(true);
    },
  );

  it.each(['Win at evil.com', 'https://evil.example', 'www.evil', '=1+1', '<b>Shivam</b>', 'me@example'])(
    'refuses %s as a name',
    (name) => {
      expect(waitlistInputSchema.safeParse({ ...draft, name }).success).toBe(false);
    },
  );

  it.each([
    'K.RAMESH',
    'k.ramesh',
    'R.Dev Sharma',
    'J.R. Singh',
    'Seán O’Neil',
    'शिवम',
    '李小龍',
    'Shivam (Sam)',
  ])('takes %s as a name', (name) => {
    expect(waitlistInputSchema.safeParse({ ...draft, name }).success).toBe(true);
    expect(findWaitlistErrors({ ...draft, name })).toEqual({});
  });

  it('keeps a name on one line', () => {
    expect(waitlistInputSchema.parse({ ...draft, name: 'Shivam\r\nBcc:  somebody' }).name).toBe(
      'Shivam Bcc: somebody',
    );
  });

  it('answers at once to a text made to keep a pattern busy', () => {
    const start = performance.now();
    for (const email of [
      'a.'.repeat(126),
      `a@${'a-'.repeat(120)}`,
      `a@${'a.'.repeat(120)}`,
      `a@${'a'.repeat(250)}`,
    ]) {
      findWaitlistErrors({ ...draft, email, name: 'a-'.repeat(40) });
    }
    expect(performance.now() - start).toBeLessThan(50);
  });

  it('says the same in the browser as on the server', () => {
    const cases = [
      {},
      { name: '  ' },
      { name: 'x'.repeat(WAITLIST_LIMITS.nameMax + 1) },
      { email: '' },
      { email: 'nobody' },
      { email: 'a@b' },
      { email: '1<hello@example.com>' },
      { name: 'evil.com' },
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
