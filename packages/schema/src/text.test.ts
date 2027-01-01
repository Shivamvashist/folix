import { describe, expect, it } from 'vitest';

import { cleanText, clip, splitItems, textSchema } from './text';

describe('cleanText', () => {
  it('takes out what Postgres refuses, and nothing else', () => {
    expect(cleanText('a\0b')).toBe('ab');
    expect(cleanText('half \ud83d emoji')).toBe('half  emoji');
    expect(cleanText('whole \u{1f600} emoji, é, 日本')).toBe('whole \u{1f600} emoji, é, 日本');
  });
});

describe('cleanText against text that deceives', () => {
  it('takes out marks that turn text around or cannot be seen', () => {
    expect(cleanText('Shivam\u202egpj.exe')).toBe('Shivamgpj.exe');
    expect(cleanText('a\u200bb\ufeffc\u2066d\u2069')).toBe('abcd');
    expect(cleanText('bell\u0007 and \u001b[31mcolour')).toBe('bell and [31mcolour');
  });

  it('keeps line breaks, joined emoji and Indian scripts whole', () => {
    const fine = 'one\ntwo\tthree \u{1f468}\u200d\u{1f4bb} क्ष्म्य शिवम Zoë';
    expect(cleanText(fine)).toBe(fine);
  });

  it('turns rare line ends into ordinary ones, so words do not run together', () => {
    expect(cleanText('Shivam\u2028Designer\u000cPage two')).toBe('Shivam\nDesigner\nPage two');
  });

  it('thins out marks piled on one letter', () => {
    expect(cleanText(`S${'\u0301'.repeat(200)}`)).toBe(`S${'\u0301'.repeat(6)}`);
  });

  it('leaves markup as text, for the page to show as it is', () => {
    expect(cleanText('<script>alert(1)</script>')).toBe('<script>alert(1)</script>');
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
