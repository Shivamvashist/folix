import { describe, expect, it } from 'vitest';

import { cleanText, clip, splitItems, textSchema } from './text';

describe('cleanText', () => {
  it('takes out what Postgres refuses, and nothing else', () => {
    expect(cleanText('a\0b')).toBe('ab');
    expect(cleanText('half \ud83d emoji')).toBe('half  emoji');
    expect(cleanText('whole \u{1f600} emoji, é, 日本')).toBe('whole \u{1f600} emoji, é, 日本');
  });
});

describe('clip', () => {
  it('never leaves half an emoji', () => {
    expect(clip('ab\u{1f600}', 3)).toBe('ab');
    expect(clip('ab\u{1f600}', 4)).toBe('ab\u{1f600}');
    expect(clip('abcdef', 3)).toBe('abc');
  });
});

describe('splitItems', () => {
  it('splits on commas and new lines, without blanks', () => {
    expect(splitItems(' React ,, CSS\nSQL ')).toEqual(['React', 'CSS', 'SQL']);
  });
});

describe('textSchema', () => {
  it('cleans before it measures', () => {
    expect(textSchema(2).parse('a\0b')).toBe('ab');
    expect(textSchema(2).safeParse('abc').success).toBe(false);
  });
});
