import { describe, expect, it } from 'vitest';

import { splitMatches } from './split-matches';

const marked = (text: string, search: string, isShort = false) =>
  splitMatches(text, search, { isShort })
    .map((part) => (part.isMatch ? `[${part.text}]` : part.text))
    .join('');

describe('splitMatches', () => {
  it('marks every match and keeps its own letters', () => {
    expect(marked('Design is design', 'design')).toBe('[Design] is [design]');
  });

  it('leaves a text alone without a search or a match', () => {
    expect(marked('Hello', '  ')).toBe('Hello');
    expect(marked('Hello', 'x')).toBe('Hello');
  });

  it('treats signs as signs', () => {
    expect(marked('a 100% (yes) role', '100% (')).toBe('a [100% (]yes) role');
  });

  it('brings a late match to the front of a short line', () => {
    const line = marked(`${'word '.repeat(20)}needle at last`, 'needle', true);
    expect(line.startsWith('...')).toBe(true);
    expect(line.indexOf('[needle]')).toBeLessThan(30);
  });
});
