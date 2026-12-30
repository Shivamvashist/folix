import { existsSync } from 'node:fs';

import { TEMPLATE_IDS } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { POSTER_VERSIONS } from './template-posters';

const PICTURES = new URL('../../public/images/templates/', import.meta.url);

describe('template posters', () => {
  // A missing one is made with: node tooling/posters/take.mjs
  it.each(TEMPLATE_IDS)('has both pictures of %s', (id) => {
    expect(POSTER_VERSIONS[id]).toMatch(/^[0-9a-f]{8}$/);
    for (const width of [640, 1200]) expect(existsSync(new URL(`${id}-${width}.webp`, PICTURES))).toBe(true);
  });
});
