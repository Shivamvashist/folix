import { describe, expect, it } from 'vitest';

import { isWithin, toHostname } from './domain';

describe('toHostname', () => {
  it.each([
    ['shivam.com', 'shivam.com'],
    ['  Shivam.COM. ', 'shivam.com'],
    ['https://www.shivam.com/about?x=1#y', 'shivam.com'],
    ['www.shivam.co.in', 'shivam.co.in'],
    ['portfolio.shivam.dev', 'portfolio.shivam.dev'],
    ['www.com', 'www.com'],
    ['bücher.de', 'xn--bcher-kva.de'],
  ])('reads %s', (typed, hostname) => {
    expect(toHostname(typed)).toBe(hostname);
  });

  it.each([
    '',
    'shivam',
    'shivam .com',
    'me@shivam.com',
    '127.0.0.1',
    '[::1]',
    '2130706433',
    '0x7f.1',
    'shivam.com:8080',
    'ftp://shivam.com',
    'javascript:alert(1)',
    '-shivam.com',
    'shi_vam.com',
    'a..com',
    `${'a'.repeat(64)}.com`,
    `${'abcdefgh.'.repeat(30)}com`,
    'x'.repeat(600),
  ])('refuses %s', (typed) => {
    expect(toHostname(typed)).toBeNull();
  });
});

describe('isWithin', () => {
  it('means the name itself and what is under it', () => {
    expect(isWithin('folix.in', 'folix.in')).toBe(true);
    expect(isWithin('a.folix.in', 'folix.in')).toBe(true);
    expect(isWithin('notfolix.in', 'folix.in')).toBe(false);
  });
});
