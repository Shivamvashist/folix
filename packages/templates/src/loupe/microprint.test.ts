import { createDemoContent, setSectionVisibility } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { collectPrint, placeRow } from './microprint';

describe('collectPrint', () => {
  const content = createDemoContent();

  it('prints with the work and its tools, each word once', () => {
    const words = collectPrint(content).map(({ text }) => text);
    expect(words).toContain(content.projects[0]?.title.text);
    expect(words).toContain(content.projects[0]?.stack[0]);
    expect(new Set(words.map((word) => word.toLowerCase())).size).toBe(words.length);
  });

  it('never prints with what the owner has hidden', () => {
    const hidden = setSectionVisibility(content, 'projects', false);
    const titles = content.projects.map(({ title }) => title.text);
    expect(collectPrint(hidden).filter(({ text }) => titles.includes(text))).toEqual([]);
  });

  it('has nothing to print with on an empty page', () => {
    expect(collectPrint({ ...content, projects: [], experience: [], skills: [] })).toEqual([]);
  });
});

describe('placeRow', () => {
  const widths = [10, 30, 20];

  it('covers the whole stretch without a gap', () => {
    for (const row of [0, 1, 7, -3]) {
      const placed = placeRow(widths, row, 100, 250);
      expect(placed[0]?.x).toBeLessThanOrEqual(100);
      const last = placed.at(-1);
      expect((last?.x ?? 0) + (widths[last?.index ?? 0] ?? 0)).toBeGreaterThanOrEqual(250);
      placed.slice(1).forEach((word, at) => {
        const before = placed[at];
        expect(word.x).toBeCloseTo((before?.x ?? 0) + (widths[before?.index ?? 0] ?? 0));
      });
    }
  });

  it('is the same line from wherever it is looked at', () => {
    const [here] = placeRow(widths, 4, 100, 101);
    const wide = placeRow(widths, 4, 0, 400);
    expect(wide.some(({ index, x }) => index === here?.index && Math.abs(x - here.x) < 0.001)).toBe(true);
  });

  it('gives up on nothing', () => {
    expect(placeRow([], 0, 0, 100)).toEqual([]);
    expect(placeRow([0], 0, 0, 100)).toEqual([]);
  });
});
