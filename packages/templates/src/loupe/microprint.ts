import type { PortfolioContent } from '@folix/schema';

import { getVisibleSections, toToolKey } from '../parts';

/** The name is printed from these. `isStrong` words are pieces of work, the rest is what they took. */
export type PrintWord = { text: string; isStrong: boolean };

/** Enough for a pattern nobody sees repeat, and few enough to draw in a frame. */
const MOST_WORDS = 60;

/** Everything a visitor can read further down, as the words to print the name with. */
export function collectPrint(content: PortfolioContent): PrintWord[] {
  const sections = getVisibleSections(content);
  const work = [
    ...(sections.includes('projects')
      ? content.projects.map(({ title, stack }) => ({ name: title.text, stack }))
      : []),
    ...(sections.includes('experience')
      ? content.experience.map(({ company, role, stack }) => ({ name: company.trim() || role, stack }))
      : []),
    ...(sections.includes('skills') ? content.skills.map(({ items }) => ({ name: '', stack: items })) : []),
  ];
  const seen = new Set<string>();
  const words = work.flatMap(({ name, stack }) => [
    { text: name.trim(), isStrong: true },
    ...stack.map((tool) => ({ text: tool.trim(), isStrong: false })),
  ]);
  return words
    .filter(({ text }) => {
      const key = toToolKey(text);
      if (key === '' || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MOST_WORDS);
}

export type Placed = { index: number; x: number };

/**
 * The words of one printed line between two points. Every line starts somewhere else in the text,
 * so words never stand in columns, and a line is the same wherever it is looked at from.
 */
export function placeRow(widths: readonly number[], row: number, from: number, to: number): Placed[] {
  const length = widths.reduce((sum, width) => sum + width, 0);
  if (length <= 0) return [];
  // An irrational step: no two lines nearby start at the same place.
  const shift = (((row * 0.618034) % 1) + 1) % 1;
  let x = -shift * length;
  x += Math.floor((from - x) / length) * length;
  const placed: Placed[] = [];
  while (x < to) {
    for (const [index, width] of widths.entries()) {
      if (x + width > from && x < to) placed.push({ index, x });
      x += width;
    }
  }
  return placed;
}
