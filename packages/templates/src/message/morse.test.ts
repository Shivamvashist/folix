import { describe, expect, it } from 'vitest';

import { toSignal } from './morse';

/** Marks back to dots and dashes, with a space between letters. */
function read(word: string): string {
  const { marks } = toSignal(word);
  return marks
    .map((mark, index) => {
      const before = marks[index - 1];
      const isNewLetter = before && mark.at - (before.at + before.long) === 3;
      return `${isNewLetter ? ' ' : ''}${mark.long === 3 ? '-' : '.'}`;
    })
    .join('');
}

describe('toSignal', () => {
  it('writes a name in Morse', () => {
    expect(read('Shivam')).toBe('... .... .. ...- .- --');
    expect(read('sos')).toBe('... --- ...');
  });

  it('ends with the last mark, not with a gap', () => {
    const { marks, long } = toSignal('Et');
    expect(marks).toEqual([
      { at: 0, long: 1 },
      { at: 4, long: 3 },
    ]);
    expect(long).toBe(7);
  });

  it('reads letters under accents, and skips spaces and signs', () => {
    expect(read('É 1!')).toBe(read('E1'));
  });

  it('stops after eight letters', () => {
    expect(read('EEEEEEEEEEEE').replaceAll(' ', '')).toBe('........');
  });

  it('says hi for an empty name or one in another script', () => {
    expect(read('')).toBe(read('hi'));
    expect(read('शिवम')).toBe(read('hi'));
    expect(read('👋')).toBe(read('hi'));
  });
});
