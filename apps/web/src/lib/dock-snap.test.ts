import { describe, expect, it } from 'vitest';

import { pickDockSnap } from './dock-snap';

const stops = { closed: 80, half: 450, full: 780 };

describe('pickDockSnap', () => {
  it.each([
    [100, 'closed'],
    [300, 'half'],
    [700, 'full'],
  ])('goes to the nearest stop from %i', (shown, snap) => {
    expect(pickDockSnap({ shown, speed: 0, stops })).toBe(snap);
  });

  it('follows a flick, past the nearest stop', () => {
    expect(pickDockSnap({ shown: 420, speed: -1.6, stops })).toBe('closed');
    expect(pickDockSnap({ shown: 480, speed: 1.2, stops })).toBe('full');
  });
});
