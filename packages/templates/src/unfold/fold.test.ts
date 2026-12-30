import { describe, expect, it } from 'vitest';

import { type Fold, foldCard, getTurn, type Point } from './fold';

const CARD: Fold = { z: 0.4, spread: 1.3, lean: 1, width: 2, height: 1.5 };
const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('foldCard', () => {
  it('stands straight up in an open book', () => {
    const { foot, top } = foldCard(CARD, Math.PI, 0);
    expect(top[0]).toBeCloseTo(foot[0]);
    expect(top[1]).toBeCloseTo(CARD.height);
    expect(top[2]).toBeCloseTo(foot[2]);
  });

  it('lies flat between closed pages', () => {
    for (const page of [0, 1, Math.PI]) {
      const card = foldCard(CARD, page, page);
      const normal: Point = [-Math.sin(page), Math.cos(page), 0];
      for (const corner of [card.top, card.left.top, card.right.top, card.left.foot, card.right.foot]) {
        expect(dot(corner, normal)).toBeCloseTo(0);
      }
    }
  });

  it('is made of stiff paper: no edge stretches and no corner opens, at any angle', () => {
    for (const lean of [1, -1] as const) {
      for (let right = 0; right <= Math.PI; right += 0.3) {
        for (let left = right; left <= Math.PI; left += 0.3) {
          const { foot, top, ...card } = foldCard({ ...CARD, lean }, left, right);
          expect(length(foot, top)).toBeCloseTo(CARD.height);
          for (const side of [card.left, card.right]) {
            expect(length(foot, side.foot)).toBeCloseTo(CARD.width);
            expect(length(side.foot, side.top)).toBeCloseTo(CARD.height);
            expect(length(side.foot, top)).toBeCloseTo(Math.hypot(CARD.width, CARD.height));
          }
        }
      }
    }
  });

  it('stays glued to its pages', () => {
    const [left, right] = [2.6, 0.5];
    const card = foldCard(CARD, left, right);
    expect(Math.atan2(card.left.foot[1], card.left.foot[0])).toBeCloseTo(left);
    expect(Math.atan2(card.right.foot[1], card.right.foot[0])).toBeCloseTo(right);
  });
});

describe('getTurn', () => {
  it('turns one page after another', () => {
    expect([0, 1, 2].map((page) => getTurn(page, 1.5))).toEqual([1, 0.5, 0]);
  });
});
