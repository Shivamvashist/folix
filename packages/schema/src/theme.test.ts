import { describe, expect, it } from 'vitest';

import { themeSchema } from './theme';

describe('themeSchema', () => {
  it('accepts a theme saved before Reel timings existed', () => {
    expect(themeSchema.safeParse({ accent: 'lime' }).success).toBe(true);
  });

  it('accepts a pace and clip lengths within bounds', () => {
    const theme = { accent: 'sky', reel: { pace: 'brisk', seconds: { intro: 5, 'work-a1': 60 } } };
    expect(themeSchema.safeParse(theme).success).toBe(true);
  });

  it('rejects a clip length outside the bounds or not a whole second', () => {
    for (const seconds of [2, 61, 4.5, -1]) {
      const theme = { accent: 'sky', reel: { pace: 'natural', seconds: { intro: seconds } } };
      expect(themeSchema.safeParse(theme).success).toBe(false);
    }
  });

  it('rejects an unknown pace and unknown keys', () => {
    expect(themeSchema.safeParse({ accent: 'sky', reel: { pace: 'warp', seconds: {} } }).success).toBe(false);
    expect(themeSchema.safeParse({ accent: 'sky', css: 'body{}' }).success).toBe(false);
  });

  it('rejects more clip timings than any portfolio can have', () => {
    const seconds = Object.fromEntries(Array.from({ length: 41 }, (_, index) => [`clip-${index}`, 5]));
    expect(themeSchema.safeParse({ accent: 'sky', reel: { pace: 'natural', seconds } }).success).toBe(false);
  });
});
