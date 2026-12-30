import { breakLines } from '../fit-name';
import { type Card, DEPTHS, FRONT, place } from './card';
import { box, circle, cloud, createDice, hills, polygon, star } from './shapes';

/** A sign in front of a scene, on two posts, with the title of what it shows. */
function buildSign(title: string): Card {
  const words = title.trim().split(/\s+/).filter(Boolean);
  const lines = breakLines(words, title.length > 15 && words.length > 1 ? 2 : 1).slice(0, 2);
  const high = lines.length > 1 ? 0.72 : 0.5;
  return {
    ...FRONT,
    z: 0.55,
    width: 1.75,
    height: 1.12,
    draw: (pen) => {
      const { pop, pale, ink } = pen.papers;
      for (const x of [-1.2, 1.12]) pen.cut(ink, box(x, 0, 0.09, 0.6));
      pen.cut(pop, box(-1.62, 0.32, 3.24, high, 0.1));
      lines.forEach((line, index) =>
        pen.words(
          pale,
          {
            text: line,
            x: 0,
            y: 0.32 + (high - lines.length * 0.31) / 2 + 0.07 + (lines.length - 1 - index) * 0.31,
            size: 0.32,
            room: 2.95,
          },
          { isLit: true },
        ),
      );
    },
  };
}

type Scenery = (layer: number, dice: () => number) => Card;

const city: Scenery = (layer, dice) => ({
  ...place(layer, 2.45 - layer * 0.1, 2.3 - layer * 0.42),
  draw: (pen) => {
    const { far, accent, deep, ink } = pen.papers;
    const colour = [far, accent, deep, ink][layer] ?? deep;
    const most = pen.height - 0.3;
    let x = -pen.width + 0.08;
    while (x < pen.width - 0.3) {
      const wide = Math.min(0.34 + dice() * 0.34, pen.width - 0.08 - x);
      // Lower in the middle, so the layer behind is seen.
      const high =
        most * (0.42 + 0.58 * Math.min(1, Math.abs(x + wide / 2) / (pen.width * 0.7))) * (0.7 + dice() * 0.3);
      pen.cut(colour, box(x, 0, wide - 0.03, high));
      if (dice() > 0.6) pen.cut(colour, box(x + wide / 2 - 0.02, high, 0.04, 0.2));
      for (let row = 0.2; row < high - 0.16; row += 0.2) {
        for (let column = 0.08; column < wide - 0.14; column += 0.14) {
          if (dice() > 0.42) pen.light(box(x + column, row, 0.075, 0.1));
        }
      }
      x += wide;
    }
  },
});

const peaks: Scenery = (layer, dice) => ({
  ...place(layer, 2.5 - layer * 0.05, 2.35 - layer * 0.5),
  draw: (pen) => {
    const { far, accent, deep, pale, pop } = pen.papers;
    const colour = [far, accent, deep, accent][layer] ?? deep;
    if (layer === 3) {
      pen.cut(colour, hills(pen.width - 0.08, [0.6, 0.3, 0.2, 0.34, 0.56]));
      return;
    }
    const tops = layer % 2 === 0 ? [-1.35, 0.55] : [-0.5, 1.4];
    tops.forEach((x, index) => {
      const high = (pen.height - 0.42) * (index === layer % 2 ? 1 : 0.74) * (0.9 + dice() * 0.1);
      const half = high * 0.62;
      const [left, right] = [Math.max(x - half, -pen.width + 0.08), Math.min(x + half, pen.width - 0.08)];
      pen.cut(colour, polygon([left, 0], [x, high], [right, 0]));
      pen.mark(
        pale,
        polygon(
          [x, high],
          [x - half * 0.27, high * 0.73],
          [x - half * 0.1, high * 0.79],
          [x + half * 0.05, high * 0.69],
          [x + half * 0.27, high * 0.73],
        ),
      );
      if (layer === 0 && index === 0) {
        pen.cut(deep, box(x - 0.02, high - 0.02, 0.045, 0.34));
        pen.cut(pop, polygon([x + 0.02, high + 0.32], [x + 0.34, high + 0.22], [x + 0.02, high + 0.11]));
      }
    });
    pen.cut(colour, box(-pen.width + 0.08, 0, pen.width * 2 - 0.16, 0.14));
  },
});

const sea: Scenery = (layer, dice) => ({
  ...place(layer, 2.5, layer === 0 ? 2.3 : 1.7 - layer * 0.28),
  draw: (pen) => {
    const { far, accent, deep, pale, pop, sun } = pen.papers;
    if (layer === 0) {
      pen.cut(sun, circle(-0.85, 1.4, 0.55));
      pen.cut(far, box(-0.9, 0, 0.1, 1));
      pen.cut(pale, cloud(1.2, 1.5, 0.62));
      pen.cut(far, box(1.2, 0, 0.1, 1.4));
    }
    const colour = [far, accent, deep, accent][layer] ?? deep;
    const high = layer === 0 ? 0.75 : 0.62 - layer * 0.1;
    const count = 7 + layer;
    const crests = Array.from(
      { length: count * 2 + 1 },
      (_, at) => high + (at % 2 === 0 ? 0 : 0.17) + dice() * 0.05,
    );
    if (layer === 1) {
      const x = 0.95;
      pen.cut(pop, polygon([x - 0.55, 0.92], [x + 0.6, 0.92], [x + 0.4, 0.5], [x - 0.36, 0.5]));
      pen.cut(deep, box(x - 0.02, 0.9, 0.05, 0.66));
      pen.cut(pale, polygon([x + 0.06, 1.52], [x + 0.06, 1], [x + 0.5, 1]));
      pen.cut(sun, polygon([x - 0.05, 1.4], [x - 0.05, 1], [x - 0.38, 1]));
      pen.light(circle(x - 0.05, 0.72, 0.06));
      pen.light(circle(x + 0.18, 0.72, 0.06));
    }
    pen.cut(colour, hills(2.42, crests));
  },
});

const woods: Scenery = (layer, dice) => ({
  ...place(layer, 2.5 - layer * 0.05, 2.35 - layer * 0.42),
  draw: (pen) => {
    const { far, accent, deep, ink, sun } = pen.papers;
    if (layer === 0) {
      pen.cut(sun, circle(0.1, 1.72, 0.46));
      pen.cut(far, box(0.05, 0, 0.1, 1.3));
      for (const [x, y] of [
        [-0.9, 2.1],
        [1.2, 2],
        [-1.8, 1.9],
      ] as const) {
        pen.cut(sun, star(x, y, 0.1));
        pen.cut(far, box(x - 0.025, 0, 0.05, y - 0.06));
      }
    }
    const colour = [far, accent, deep, ink][layer] ?? deep;
    const count = 7 - layer;
    for (let tree = 0; tree < count; tree++) {
      const x = -pen.width + 0.42 + (tree / (count - 1)) * (pen.width * 2 - 0.84);
      const edge = Math.min(1, Math.abs(x) / 1.7);
      const high = (pen.height - 0.5) * (0.42 + 0.5 * edge) * (0.85 + dice() * 0.15);
      pen.cut(colour, box(x - 0.045, 0, 0.09, high * 0.3));
      for (const [from, to, half] of [
        [0.14, 0.6, 0.34],
        [0.38, 0.8, 0.27],
        [0.6, 1, 0.2],
      ] as const) {
        pen.cut(colour, polygon([x - half, high * from], [x, high * to], [x + half, high * from]));
      }
    }
    pen.cut(colour, hills(pen.width - 0.08, [0.2, 0.13, 0.18, 0.12, 0.2]));
    // Somebody lives here.
    if (layer === 1) {
      pen.cut(pen.papers.pop, box(-0.36, 0, 0.72, 0.46));
      pen.cut(ink, polygon([-0.5, 0.44], [0, 0.86], [0.5, 0.44]));
      pen.light(box(-0.24, 0.14, 0.17, 0.19));
      pen.light(box(0.07, 0.14, 0.17, 0.19));
    }
  },
});

const launch: Scenery = (layer, dice) => ({
  ...place(layer, layer === 1 ? 1.5 : 2.5, layer < 2 ? 2.45 : 1.3 - (layer - 2) * 0.35),
  draw: (pen) => {
    const { far, accent, deep, pale, pop, sun } = pen.papers;
    if (layer === 0) {
      for (let at = 0; at < 9; at++) {
        const x = -2.2 + at * 0.55;
        const y = 1.15 + dice() * 1.1;
        pen.cut(far, box(x - 0.02, 0, 0.04, y));
        const size = 0.12 + dice() * 0.07;
        pen.cut(at % 3 === 0 ? pop : sun, star(x, y, size));
        pen.light(star(x, y, size * 0.6));
      }
      pen.cut(far, hills(2.42, [0.3, 0.7, 0.45, 0.75, 0.3]));
      return;
    }
    if (layer === 1) {
      pen.cut(sun, polygon([-0.2, 0.55], [0, 0.02], [0.2, 0.55]));
      pen.cut(pop, polygon([-0.3, 0.95], [-0.62, 0.4], [-0.24, 0.52]));
      pen.cut(pop, polygon([0.3, 0.95], [0.62, 0.4], [0.24, 0.52]));
      pen.cut(pale, (path) => {
        path.moveTo(-0.3, 0.52);
        path.bezierCurveTo(-0.44, 1.3, -0.3, 1.9, 0, 2.3);
        path.bezierCurveTo(0.3, 1.9, 0.44, 1.3, 0.3, 0.52);
        path.closePath();
      });
      pen.mark(accent, polygon([-0.21, 1.94], [0, 2.3], [0.21, 1.94]));
      pen.mark(deep, box(-0.33, 0.72, 0.66, 0.09));
      pen.mark(deep, circle(0, 1.42, 0.2));
      pen.light(circle(0, 1.42, 0.14));
      return;
    }
    const colour = layer === 2 ? pale : accent;
    for (let at = 0; at < 6; at++)
      pen.cut(colour, cloud(-1.9 + at * 0.76, 0.3 + dice() * 0.14, 0.42 + dice() * 0.14));
    pen.cut(colour, box(-2.2, 0, 4.4, 0.3));
  },
});

const SCENERY: readonly Scenery[] = [city, woods, launch, peaks, sea];

/** A project: a scene of its own, one layer deep for each point its owner made, and its title on a sign. */
export function buildProject(index: number, title: string, points: number): Card[] {
  const scenery = SCENERY[index % SCENERY.length] ?? city;
  const dice = createDice(`${title}${index}`);
  const layers = Math.max(2, Math.min(DEPTHS.length, points));
  const cards = Array.from({ length: layers }, (_, layer) => scenery(layer, dice));
  return [...cards, buildSign(title)];
}
