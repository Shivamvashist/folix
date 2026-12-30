import { describe, expect, it } from 'vitest';

import { themeSchema } from './theme';
import { RETIRED_AVATARS } from './theme-options';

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

  it('accepts either font on its own, and rejects a font that is not offered', () => {
    expect(themeSchema.safeParse({ accent: 'sky', fonts: { heading: 'fraunces' } }).success).toBe(true);
    expect(themeSchema.safeParse({ accent: 'sky', fonts: { body: 'newsreader' } }).success).toBe(true);
    expect(themeSchema.safeParse({ accent: 'sky', fonts: {} }).success).toBe(true);
    expect(themeSchema.safeParse({ accent: 'sky', fonts: { heading: 'Comic Sans' } }).success).toBe(false);
  });

  it('accepts a character from the list, and nothing else', () => {
    expect(themeSchema.safeParse({ accent: 'sky', avatar: 'shades' }).success).toBe(true);
    expect(themeSchema.safeParse({ accent: 'sky', avatar: '../secret' }).success).toBe(false);
    expect(themeSchema.safeParse({ accent: 'sky', avatar: 'toString' }).success).toBe(false);
  });

  it('gives a portfolio saved with a retired character the one nearest to it', () => {
    for (const [retired, successor] of Object.entries(RETIRED_AVATARS)) {
      expect(themeSchema.parse({ accent: 'sky', avatar: retired }).avatar).toBe(successor);
    }
    expect(themeSchema.parse({ accent: 'sky' })).toEqual({ accent: 'sky' });
  });

  it('rejects more clip timings than any portfolio can have', () => {
    const seconds = Object.fromEntries(Array.from({ length: 41 }, (_, index) => [`clip-${index}`, 5]));
    expect(themeSchema.safeParse({ accent: 'sky', reel: { pace: 'natural', seconds } }).success).toBe(false);
  });
});
