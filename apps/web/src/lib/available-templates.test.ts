import { HELD_TEMPLATE_IDS, RELEASED_TEMPLATE_IDS } from '@folix/schema';
import { TEMPLATE_COLLECTIONS, TEMPLATE_LIST, TEMPLATES } from '@folix/templates';
import { describe, expect, it } from 'vitest';

import { TASTE_LOOKS } from '@/components/tastes/looks';
import * as marketing from '@/content/marketing';
import * as tour from '@/content/tour';
import { getAvailableTemplates } from '@/lib/available-templates';

const NUMBERS = /\b(five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|\d+) templates\b/i;

describe('templates that are held back', () => {
  it('are in no list a person can see', () => {
    const shown = [
      ...TEMPLATE_LIST,
      ...TEMPLATE_COLLECTIONS.flatMap(({ templates }) => templates),
      ...getAvailableTemplates([]).list,
    ].map(({ id }) => id);
    for (const id of HELD_TEMPLATE_IDS) expect(shown).not.toContain(id);
    expect(TEMPLATE_LIST.map(({ id }) => id)).toEqual(RELEASED_TEMPLATE_IDS);
  });

  it('are not named on the landing page or the tour, and stand for no taste', () => {
    const text = JSON.stringify([marketing, tour]);
    for (const id of HELD_TEMPLATE_IDS) {
      expect(text).not.toMatch(new RegExp(`\\b${TEMPLATES[id].name}\\b`));
      expect(TASTE_LOOKS.map(({ templateId }) => templateId)).not.toContain(id);
    }
  });

  it('are not counted in any text: how many can be had depends on the switch for premium', () => {
    expect(JSON.stringify([marketing, tour])).not.toMatch(NUMBERS);
  });
});
