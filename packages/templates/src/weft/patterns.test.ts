import { describe, expect, it } from 'vitest';

import { CLOSING_CLOTH, toRecipe, weaveFor } from './patterns';
import type { Palette } from './yarn';

const PALETTE: Palette = {
  ink: [10, 10, 10],
  wool: [240, 240, 240],
  accent: [200, 40, 40],
  tint: [220, 140, 140],
  dusk: [170, 30, 30],
  shade: [120, 20, 20],
};

describe('toRecipe', () => {
  it('gives one stripe per tool, wider for a longer name', () => {
    const { stripes } = toRecipe(0, ['Go', 'React', 'TypeScript'], 'Any title');
    expect(stripes).toHaveLength(3);
    expect(stripes[0]).toBeLessThan(stripes[2] ?? 0);
  });

  it('always gives the same cloth for the same project', () => {
    expect(toRecipe(2, ['React'], 'One')).toEqual(toRecipe(2, ['React'], 'Another title'));
  });

  it('weaves the title when there are no tools, and something even without a title', () => {
    expect(toRecipe(0, ['  '], 'Two words').stripes).toHaveLength(2);
    expect(toRecipe(0, [], '').stripes.length).toBeGreaterThan(0);
  });
});

describe('weaveFor', () => {
  it('has threads both ways and an even draft for every project and the closing cloth', () => {
    const recipes = Array.from({ length: 12 }, (_, index) => toRecipe(index, ['React', 'Figma'], 'Title'));
    for (const recipe of [...recipes, CLOSING_CLOTH]) {
      const { draft, warp, weft } = weaveFor(recipe, PALETTE);
      expect(warp.length).toBeGreaterThan(0);
      expect(weft.length).toBeGreaterThan(0);
      expect(new Set(draft.map((row) => row.length)).size).toBe(1);
    }
  });

  it('keeps the stripe that is brought forward and fades the others', () => {
    const recipe = toRecipe(3, ['React', 'Figma', 'Rust'], 'Title');
    const plain = weaveFor(recipe, PALETTE).warp;
    const lit = weaveFor(recipe, PALETTE, { stripe: 0, amount: 1 }).warp;
    expect(lit[0]).toEqual(plain[0]);
    expect(lit.some((thread, index) => String(thread) !== String(plain[index]))).toBe(true);
  });
});
