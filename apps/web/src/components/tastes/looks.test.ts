import { TEMPLATE_IDS, themeSchema } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { getBuildLook } from '@/components/tastes/build-look';
import { getTasteLook, pickLook, TASTE_LOOKS } from '@/components/tastes/looks';
import { getTasteTiles } from '@/components/tastes/taste-grid';
import { TASTES } from '@/content/tastes';

describe('the tastes', () => {
  it('dress each look in a theme an owner could pick', () => {
    for (const look of TASTE_LOOKS) expect(themeSchema.safeParse(look.theme).success).toBe(true);
  });

  it('have one look each, and no two alike', () => {
    const picked = TASTES.map((taste) => getTasteLook(taste.id).templateId);
    expect(new Set(picked).size).toBe(TASTE_LOOKS.length);
  });

  it('can all come up as a surprise, and never the one just shown', () => {
    const last = TASTE_LOOKS.at(-1)?.templateId ?? null;
    const reached = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.05) {
      reached.add(pickLook(null, { random: () => roll }).templateId);
      expect(pickLook(last, { random: () => roll }).templateId).not.toBe(last);
    }
    expect(reached.size).toBe(TASTE_LOOKS.length);
  });

  it('never surprise with a template that is off, also when only the last one is left', () => {
    const isOff = (id: string) => id !== 'ink';
    for (let roll = 0; roll < 1; roll += 0.1) {
      expect(pickLook('ink', { random: () => roll, isOff }).templateId).toBe('ink');
    }
  });

  it('stand without a hole however many are left', () => {
    const count = (off: readonly string[]) => getTasteTiles((id) => off.includes(id));
    expect(count([]).tiles.map((tile) => tile.isWide)).toEqual([false, false, false, false, true]);
    expect(count(['nova']).tiles.some((tile) => tile.isWide)).toBe(false);
    expect(count(['nova', 'pond', 'cameo', 'alcove']).tiles).toHaveLength(1);
  });
});

describe('the build animation', () => {
  it('has somewhere to end for every template', () => {
    for (const id of TEMPLATE_IDS) expect(getBuildLook(id).arrangement.name).toHaveLength(3);
  });

  it('ends dark for the templates that are dark', () => {
    expect(getBuildLook('console').tone).toBe('night');
    expect(getBuildLook('folio').tone).toBe('paper');
  });
});
