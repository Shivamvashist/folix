import { TEMPLATE_IDS, themeSchema } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { getBuildLook } from '@/components/tastes/build-look';
import { getTasteLook, pickLook, TASTE_LOOKS } from '@/components/tastes/looks';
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
      reached.add(pickLook(null, () => roll).templateId);
      expect(pickLook(last, () => roll).templateId).not.toBe(last);
    }
    expect(reached.size).toBe(TASTE_LOOKS.length);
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
