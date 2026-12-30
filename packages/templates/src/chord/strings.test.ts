import { describe, expect, it } from 'vitest';

import { getCrossed, Strings } from './strings';

describe('getCrossed', () => {
  it('meets the strings in the order of the hand', () => {
    expect(getCrossed(0, 1, 4)).toEqual([0, 1, 2, 3]);
    expect(getCrossed(0.7, 0.1, 4)).toEqual([2, 1, 0]);
    expect(getCrossed(0.2, 0.3, 4)).toEqual([]);
  });

  it('plucks a string once when the hand stops on it', () => {
    expect([...getCrossed(0, 0.125, 4), ...getCrossed(0.125, 0.3, 4)]).toEqual([0]);
  });
});

describe('Strings', () => {
  it('comes to rest, so that nothing is drawn for no reason', () => {
    const strings = new Strings([
      { label: 'React', weight: 1 },
      { label: 'Go', weight: 0 },
    ]);
    expect(strings.step(0.016)).toBe(false);
    strings.pluck(0, 0.5, 1);
    expect(strings.step(0.016)).toBe(true);
    let frames = 0;
    while (strings.step(0.016)) frames += 1;
    expect(frames * 0.016).toBeLessThan(4);
  });
});
