import { describe, expect, it, vi } from 'vitest';

import { getClientAddress, getNetworkPart, hashVisitor, isAutomatedClient } from './visitor';

vi.mock('server-only', () => ({}));
vi.mock('@/env', () => ({ env: { BETTER_AUTH_SECRET: 'a secret for tests' } }));

describe('getNetworkPart', () => {
  it('keeps an IPv4 address whole, also when it is written as IPv6', () => {
    expect(getNetworkPart('203.0.113.7')).toBe('203.0.113.7');
    expect(getNetworkPart('::ffff:203.0.113.7')).toBe('203.0.113.7');
  });

  it('counts a block of IPv6 addresses as one visitor', () => {
    expect(getNetworkPart('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(getNetworkPart('2001:DB8:0001:2::1'));
    expect(getNetworkPart('2001:db8:1:2::1')).not.toBe(getNetworkPart('2001:db8:1:3::1'));
  });
});

describe('hashVisitor', () => {
  it('is the same for one visitor and gives nothing away', () => {
    expect(hashVisitor('203.0.113.7')).toBe(hashVisitor('203.0.113.7'));
    expect(hashVisitor('203.0.113.7')).not.toBe(hashVisitor('203.0.113.8'));
    expect(hashVisitor('203.0.113.7')).not.toContain('203');
  });
});

describe('what the request says about a visitor', () => {
  it('takes the first forwarded address', () => {
    expect(getClientAddress(new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' }))).toBe('203.0.113.7');
    expect(getClientAddress(new Headers())).toBe('');
  });

  it('does not count robots or clients without a name', () => {
    expect(isAutomatedClient(new Headers())).toBe(true);
    expect(isAutomatedClient(new Headers({ 'user-agent': 'Googlebot/2.1' }))).toBe(true);
    expect(isAutomatedClient(new Headers({ 'user-agent': 'Mozilla/5.0 Safari/605' }))).toBe(false);
  });
});
