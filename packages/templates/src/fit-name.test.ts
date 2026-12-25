import { describe, expect, it } from 'vitest';

import { fitName } from './fit-name';

const ROOM = { width: 90, height: 30, smallest: 4.5, letter: 1 };

describe('fitName', () => {
  it('keeps every word, in order', () => {
    const name = 'Shivam Venkata Krishnan of Bengaluru';
    expect(fitName(name, ROOM).lines.join(' ')).toBe(name);
  });

  it('sets a short name larger than a long one', () => {
    expect(fitName('Shivam', ROOM).size).toBeGreaterThan(fitName('Shivam Venkatanarasimha', ROOM).size);
  });

  it('never goes below the smallest size, or above the height it has', () => {
    expect(fitName('W'.repeat(80), ROOM).size).toBe(ROOM.smallest);
    expect(fitName('I', ROOM).size).toBeLessThanOrEqual(ROOM.height / 0.9 + 0.01);
  });

  it('sets a name larger in a narrow font', () => {
    const narrow = fitName('Shivam Venkatesh', { ...ROOM, letter: 0.6 });
    expect(narrow.size).toBeGreaterThan(fitName('Shivam Venkatesh', ROOM).size);
  });

  it('does not break a single word', () => {
    expect(fitName('Venkatanarasimharajuvaripeta', ROOM).lines).toHaveLength(1);
  });

  it('copes with an empty name and with the longest one allowed', () => {
    expect(fitName('', ROOM).lines).toEqual(['']);
    const many = Array.from({ length: 40 }, () => 'a').join(' ');
    expect(fitName(many, ROOM).lines.join(' ')).toBe(many);
  });
});
