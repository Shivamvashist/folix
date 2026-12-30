import { createDemoContent } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { foldCard } from './fold';
import { PAGE } from './prints';
import { cutScene } from './scenes';
import { getSpreads, type Subject } from './spreads';

const SUBJECTS: Subject[] = [
  { kind: 'name', name: 'Shivam' },
  { kind: 'name', name: 'Shivam Kumar Vashisht the Second' },
  { kind: 'name', name: '' },
  ...Array.from({ length: 12 }, (_, index): Subject => ({
    kind: 'project',
    index,
    title: '',
    points: index,
  })),
  { kind: 'street', towers: [] },
  { kind: 'street', towers: Array.from({ length: 12 }, () => ({ name: 'Folix', years: 40 })) },
  { kind: 'garden', groups: [] },
  { kind: 'garden', groups: Array.from({ length: 8 }, () => ['React']) },
  { kind: 'school', count: 6 },
  { kind: 'letter' },
];

describe('cutScene', () => {
  it('makes only cards that disappear between the pages of the closed book', () => {
    for (const subject of SUBJECTS) {
      for (const card of cutScene(subject)) {
        const { foot, top, left, right } = foldCard(card, 0, 0);
        for (const [x, , z] of [foot, top, left.foot, left.top, right.foot, right.top]) {
          expect(x, `${subject.kind} sticks out at the side`).toBeLessThan(PAGE.width);
          expect(Math.abs(z), `${subject.kind} sticks out at the top or bottom`).toBeLessThan(PAGE.depth / 2);
        }
      }
    }
  });
});

describe('getSpreads', () => {
  it('has an opening, a spread for each project and one for each other section that shows', () => {
    const content = createDemoContent();
    const spreads = getSpreads(content);
    const others = content.sections.filter(
      ({ id, isVisible }) => isVisible && id !== 'about' && id !== 'projects',
    );
    expect(spreads).toHaveLength(1 + content.projects.length + others.length);
    expect(new Set(spreads.map(({ id }) => id)).size).toBe(spreads.length);
  });
});
