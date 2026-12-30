/**
 * The geometry of a V-fold, the piece most pop-up books are made of: one card, creased in the middle,
 * glued to both pages along two lines that meet at the spine. Nothing here is animated by hand. The
 * angle between the pages decides where every corner is, so what stands up when a page turns also
 * lies flat when the book is closed.
 *
 * The spine runs along z. A page is given by its angle around it: 0 lies to the right, π to the left.
 */

export type Point = readonly [x: number, y: number, z: number];

export type Fold = {
  /** Where the crease meets the spine. */
  z: number;
  /** Angle between the spine and each line of glue. Close to a right angle, the card is almost a wall. */
  spread: number;
  /** Which way the glued lines lean: 1 towards the reader, -1 away. The card folds down the other way. */
  lean: 1 | -1;
  /** Half the width of the card, from the crease to its edge. */
  width: number;
  height: number;
};

export type FoldedCard = {
  /** Bottom and top of the crease. */
  foot: Point;
  top: Point;
  left: { foot: Point; top: Point };
  right: { foot: Point; top: Point };
  /** Unit vectors along the glue of each side, and up the crease. */
  axes: { left: Point; right: Point; up: Point };
};

const add = (a: Point, b: Point, by = 1): Point => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];

/**
 * Every corner of the card for two page angles. `push` tips the crease a little further, in radians,
 * for a card that was poked.
 */
export function foldCard(fold: Fold, leftPage: number, rightPage: number, push = 0): FoldedCard {
  const { z, spread, lean, width, height } = fold;
  const half = (leftPage - rightPage) / 2;
  const middle = (leftPage + rightPage) / 2;
  const along = Math.cos(spread) * lean;
  const out = Math.sin(spread);
  const glue = (page: number): Point => [Math.cos(page) * out, Math.sin(page) * out, along];

  // The crease stays at a right angle to both glued lines, and in the plane halfway between the pages.
  const tilt = Math.PI / 2 + Math.atan(Math.tan(spread) * Math.cos(half)) + push;
  const rise = Math.sin(tilt);
  const up: Point = [Math.cos(middle) * rise, Math.sin(middle) * rise, Math.cos(tilt) * lean];

  const foot: Point = [0, 0, z];
  const [left, right] = [glue(leftPage), glue(rightPage)];
  const side = (axis: Point) => {
    const base = add(foot, axis, width);
    return { foot: base, top: add(base, up, height) };
  };
  return {
    foot,
    top: add(foot, up, height),
    left: side(left),
    right: side(right),
    axes: { left, right, up },
  };
}

/** How far each page has turned, from 0 (right) to 1 (left), when `progress` pages have been turned. */
export const getTurn = (page: number, progress: number): number => Math.min(1, Math.max(0, progress - page));
