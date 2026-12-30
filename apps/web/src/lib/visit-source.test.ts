import { describe, expect, it } from 'vitest';

import { getVisitSource } from '@/lib/visit-source';

describe('getVisitSource', () => {
  it.each([
    ['', 'direct'],
    ['not an address', 'direct'],
    ['https://folix.test/', 'direct'],
    ['https://folix.test/app/new', 'direct'],
    ['https://folix.test/shivam', 'portfolio'],
    ['https://folix.test/application', 'portfolio'],
    ['https://www.google.co.in/', 'search'],
    ['https://duckduckgo.com/', 'search'],
    ['https://notgoogle.com/', 'other'],
    ['https://accounts.google.com/', 'direct'],
    ['https://t.co/abc', 'social'],
    ['https://www.linkedin.com/feed', 'social'],
    ['https://netflix.com/', 'other'],
    ['https://example.com/', 'other'],
  ])('puts %s under %s', (referrer, source) => {
    expect(getVisitSource(referrer, 'https://folix.test')).toBe(source);
  });
});
