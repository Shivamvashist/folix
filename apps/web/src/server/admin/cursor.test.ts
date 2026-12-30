import { describe, expect, it, vi } from 'vitest';

import { readCursor, toInstant, writeCursor } from './cursor';

vi.mock('server-only', () => ({}));

const encode = (text: string) => Buffer.from(text).toString('base64url');

describe('cursors', () => {
  it('come back as they left, to the microsecond', () => {
    const cursor = { at: '2026-12-30 10:00:00.123456+00', id: 'a-b_C1' };
    expect(readCursor(writeCursor(cursor) ?? undefined)).toEqual(cursor);
    expect(writeCursor(null)).toBeNull();
    expect(readCursor(undefined)).toBeUndefined();
  });

  it.each([
    '',
    'rubbish',
    encode('2026-13-45 99:00:00+00|a'),
    encode("2026-12-30 10:00:00+00|a' or 1=1"),
    encode('2026-12-30 10:00:00+00|a|b'),
  ])('are refused when we did not make them: %s', (value) => {
    expect(() => readCursor(value)).toThrow();
  });

  it('turn a time of the database into one everybody reads', () => {
    expect(toInstant('2026-12-30 10:00:00.123456+00')).toBe('2026-12-30T10:00:00.123Z');
    expect(toInstant('2026-12-30 10:00:00+05:30')).toBe('2026-12-30T04:30:00.000Z');
    expect(toInstant('yesterday')).toBeNull();
  });
});
