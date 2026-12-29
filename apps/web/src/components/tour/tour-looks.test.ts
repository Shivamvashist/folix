import { portfolioContentSchema, themeSchema } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { getTasteLook, pickLook, TOUR_LOOKS } from '@/components/tour/tour-looks';
import { TOUR, TOUR_CONTENT } from '@/content/tour';

describe('the tour', () => {
  it('shows an example every template can render', () => {
    expect(portfolioContentSchema.safeParse(TOUR_CONTENT).error).toBeUndefined();
  });

  it('dresses each look in a theme an owner could pick', () => {
    for (const look of TOUR_LOOKS) expect(themeSchema.safeParse(look.theme).success).toBe(true);
  });

  it('has one look for every taste, and no two alike', () => {
    const picked = TOUR.tastes.options.map((option) => getTasteLook(option.id).templateId);
    expect(new Set(picked).size).toBe(TOUR_LOOKS.length);
  });

  it('can reach every look, and never repeats the one just shown', () => {
    const last = TOUR_LOOKS.at(-1)?.templateId ?? null;
    const reached = new Set<string>();
    for (let roll = 0; roll < 1; roll += 0.05) {
      reached.add(pickLook(null, () => roll).templateId);
      expect(pickLook(last, () => roll).templateId).not.toBe(last);
    }
    expect(reached.size).toBe(TOUR_LOOKS.length);
  });
});
