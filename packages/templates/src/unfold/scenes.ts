import { breakLines } from '../fit-name';
import { BACK, type Card, FRONT, place } from './card';
import { buildProject } from './scenery';
import { box, circle, cloud, createDice, hills, polygon } from './shapes';
import type { Subject, Tower } from './spreads';

/** The name itself, standing up in letters of card, with the sun behind it. */
function buildName(name: string): Card[] {
  const lines = breakLines(name.trim().split(/\s+/), name.trim().includes(' ') && name.length > 9 ? 2 : 1);
  const size = lines.length > 1 ? 0.84 : 1.5;
  return [
    {
      ...BACK,
      z: -0.75,
      width: 1.75,
      height: 2.35,
      draw: (pen) => {
        const { sun, pop } = pen.papers;
        for (let ray = 0; ray < 11; ray++) {
          const angle = (ray / 10) * Math.PI;
          const [x, y] = [Math.cos(angle), Math.sin(angle)];
          pen.cut(
            pop,
            polygon(
              [x * 0.9 - y * 0.12, 0.45 + y * 0.9 + x * 0.12],
              [x * 1.62, 0.45 + y * 1.62],
              [x * 0.9 + y * 0.12, 0.45 + y * 0.9 - x * 0.12],
            ),
          );
        }
        pen.cut(sun, circle(0, 0.45, 1.05));
        pen.cut(sun, box(-1, 0, 2, 0.4));
      },
    },
    {
      ...BACK,
      z: -0.2,
      width: 2.6,
      height: 1.25,
      draw: (pen) => {
        pen.cut(pen.papers.far, hills(2.52, [0.5, 1.1, 0.62, 0.95, 0.5]));
        pen.cut(pen.papers.accent, hills(2.52, [0.72, 0.42, 0.66, 0.4, 0.8]));
      },
    },
    {
      ...FRONT,
      z: 0.15,
      width: 2.55,
      height: 1.85,
      draw: (pen) => {
        pen.cut(pen.papers.deep, box(-2.4, 0, 4.8, 0.24, 0.05));
        lines.forEach((line, index) =>
          pen.words(
            pen.papers.deep,
            { text: line, x: 0, y: 0.18 + (lines.length - 1 - index) * 0.76, size, room: 4.7 },
            { isCut: true, isLit: true },
          ),
        );
      },
    },
  ];
}

/** Hills and clouds at the far end of a street. */
const buildHorizon = (): Card => ({
  ...BACK,
  z: -1.3,
  width: 2.5,
  height: 2.3,
  draw: (pen) => {
    const { far, accent, pale } = pen.papers;
    for (const [x, y, size] of [
      [-1.35, 1.75, 0.5],
      [0.15, 1.95, 0.4],
      [1.5, 1.65, 0.56],
    ] as const) {
      pen.cut(pale, cloud(x, y, size));
      pen.cut(far, box(x - 0.04, 0, 0.08, y - 0.1));
    }
    pen.cut(far, hills(2.42, [0.85, 1.3, 0.8, 1.2, 0.75]));
    pen.cut(accent, hills(2.42, [0.5, 0.78, 0.62, 0.86, 0.95]));
  },
});

/** Roles as houses along a street. Every lit row is a year somebody worked there. */
function buildStreet(towers: readonly Tower[]): Card[] {
  const rows = [towers.slice(4, 6), towers.slice(2, 4), towers.slice(0, 2)].filter((row) => row.length > 0);
  const houses = rows.map((row, at): Card => ({
    ...(at < rows.length - 1 ? BACK : FRONT),
    z: 0.42 - (rows.length - 1 - at) * 0.72,
    width: 2.4,
    height: 2.25,
    draw: (pen) => {
      const { accent, deep, pop, far, ink, pale, sun } = pen.papers;
      const colours = [
        [far, accent],
        [accent, deep],
        [deep, pop],
      ][3 - rows.length + at] ?? [deep, pop];
      pen.cut(ink, box(-2.3, 0, 4.6, 0.12, 0.04));
      row.forEach(({ name, years }, index) => {
        const floors = Math.max(1, Math.min(6, Math.round(years)));
        const inside = 0.62 + (rows.length - 1 - at) * 0.28;
        const [wide, x] = [1.2, row.length === 1 ? -0.6 : index === 0 ? -inside - 1.2 : inside];
        const high = 0.62 + floors * 0.21;
        pen.cut(colours[index] ?? deep, box(x, 0, wide, high, 0.04));
        pen.cut(index === 0 ? sun : pale, box(x - 0.08, high - 0.02, wide + 0.16, 0.34, 0.06));
        pen.words(ink, { text: name, x: x + wide / 2, y: high + 0.08, size: 0.22, room: wide });
        for (let floor = 0; floor < floors; floor++) {
          for (let window = 0; window < 4; window++) {
            pen.light(box(x + 0.13 + window * 0.26, 0.46 + floor * 0.21, 0.16, 0.12));
          }
        }
        pen.mark(ink, box(x + wide / 2 - 0.09, 0.1, 0.18, 0.27, 0.03));
      });
    },
  }));
  return [buildHorizon(), ...houses];
}

/** Skills as a flower bed: a row for each group and a flower for each skill. */
function buildGarden(groups: readonly (readonly string[])[]): Card[] {
  const rows = groups.slice(0, 4);
  return rows.map((skills, row) => {
    const at = 4 - rows.length + (rows.length - 1 - row);
    return {
      ...place(at, 2.45, 2.3 - at * 0.31),
      draw: (pen) => {
        const { deep, pop, sun, accent, far, pale } = pen.papers;
        const dice = createDice(skills.join(''));
        const petals = [pop, sun, accent, pale][row % 4] ?? pop;
        const items = skills.slice(0, 9);
        items.forEach((_, index) => {
          const x = items.length === 1 ? 0.5 : -2 + (index / (items.length - 1)) * 4;
          const y = (pen.height - 0.5) * (0.72 + dice() * 0.28);
          const size = 0.17 + dice() * 0.05;
          pen.cut(deep, box(x - 0.03, 0, 0.06, y));
          const side = index % 2 === 0 ? 1 : -1;
          pen.cut(deep, polygon([x, y * 0.35], [x + side * 0.26, y * 0.56], [x + side * 0.05, y * 0.6]));
          for (let petal = 0; petal < 6; petal++) {
            const angle = (petal / 6) * Math.PI * 2 + index;
            pen.cut(petals, circle(x + Math.cos(angle) * size, y + Math.sin(angle) * size, size * 0.72));
          }
          pen.mark(petals === sun ? pop : sun, circle(x, y, size * 0.62));
          pen.light(circle(x, y, size * 0.4));
        });
        pen.cut(at % 2 === 0 ? far : deep, hills(2.37, [0.26, 0.16, 0.22, 0.14, 0.26]));
      },
    };
  });
}

/** Where somebody learned: a house with a clock and a flag. */
function buildSchool(count: number): Card[] {
  return [
    {
      ...BACK,
      z: -1,
      width: 2.45,
      height: 1.5,
      draw: (pen) => {
        pen.cut(pen.papers.far, hills(2.37, [0.7, 1.2, 0.8, 1.3, 0.6]));
      },
    },
    {
      ...BACK,
      z: -0.42,
      width: 2.1,
      height: 2.4,
      draw: (pen) => {
        const { pale, pop, deep, ink, sun, accent } = pen.papers;
        pen.cut(accent, box(-1.9, 0, 3.8, 0.95));
        pen.cut(deep, polygon([-2.02, 0.93], [-1.6, 1.28], [1.6, 1.28], [2.02, 0.93]));
        pen.cut(accent, box(-0.45, 0, 0.9, 1.6));
        pen.cut(deep, polygon([-0.6, 1.58], [0, 2.02], [0.6, 1.58]));
        pen.cut(ink, box(0.03, 1.95, 0.04, 0.4));
        pen.cut(pop, polygon([0.07, 2.35], [0.42, 2.25], [0.07, 2.15]));
        pen.mark(pale, circle(0, 1.34, 0.2));
        pen.mark(ink, box(-0.015, 1.34, 0.03, 0.14));
        pen.mark(ink, box(0, 1.325, 0.1, 0.03));
        pen.mark(ink, box(-0.15, 0, 0.3, 0.5, 0.12));
        // One lit pair of windows for every place in the list.
        for (let at = 0; at < 6; at++) {
          const x = at < 3 ? -1.72 + at * 0.42 : 0.62 + (at - 3) * 0.42;
          if (at < count * 2) pen.light(box(x, 0.34, 0.26, 0.34, 0.04));
          else pen.mark(sun, box(x, 0.34, 0.26, 0.34, 0.04));
        }
      },
    },
    {
      ...FRONT,
      z: 0.45,
      width: 2.2,
      height: 0.6,
      draw: (pen) => {
        for (let x = -2; x < 2.1; x += 0.32) pen.cut(pen.papers.pale, box(x - 0.06, 0, 0.12, 0.42, 0.05));
        pen.cut(pen.papers.pale, box(-2.1, 0.16, 4.2, 0.08));
      },
    },
  ];
}

/** The way to write: a letter coming out of its envelope. */
function buildLetter(): Card[] {
  return [
    {
      ...BACK,
      z: -0.7,
      width: 2.4,
      height: 2.3,
      draw: (pen) => {
        const { far, pale, sun } = pen.papers;
        pen.cut(pale, cloud(-1.35, 1.5, 0.6));
        pen.cut(pale, cloud(1.4, 1.75, 0.5));
        pen.cut(sun, circle(0.1, 1.55, 0.55));
        for (const x of [-1.4, 0.05, 1.4]) pen.cut(far, box(x - 0.05, 0, 0.1, 1.3));
        pen.cut(far, hills(2.32, [0.5, 0.85, 0.5, 0.9, 0.5]));
      },
    },
    {
      ...BACK,
      z: -0.05,
      width: 1.5,
      height: 2.05,
      draw: (pen) => {
        const { pale, pop, accent, deep } = pen.papers;
        pen.cut(accent, polygon([-1.4, 1], [0, 1.72], [1.4, 1], [1.4, 0], [-1.4, 0]));
        pen.cut(pale, box(-1.12, 0.3, 2.24, 1.66, 0.06));
        for (let line = 0; line < 3; line++) {
          pen.mark(deep, box(-0.86, 1.6 - line * 0.2, line === 2 ? 0.9 : 1.72, 0.055, 0.02));
        }
        pen.mark(pop, (path) => {
          path.moveTo(0.62, 0.86);
          path.bezierCurveTo(0.3, 1.1, 0.42, 1.32, 0.62, 1.16);
          path.bezierCurveTo(0.82, 1.32, 0.94, 1.1, 0.62, 0.86);
          path.closePath();
        });
      },
    },
    {
      ...FRONT,
      z: 0.18,
      width: 1.5,
      height: 1.15,
      draw: (pen) => {
        const { accent, deep, pop } = pen.papers;
        pen.cut(accent, polygon([-1.4, 0], [-1.4, 1.02], [0, 0.42], [1.4, 1.02], [1.4, 0]));
        pen.mark(deep, polygon([-1.4, 0], [0, 0.5], [1.4, 0], [0, 0.42]));
        pen.mark(pop, circle(0, 0.44, 0.13));
      },
    },
  ];
}

/** Cuts what stands on two pages. */
export function cutScene(subject: Subject): Card[] {
  switch (subject.kind) {
    case 'name':
      return buildName(subject.name);
    case 'project':
      return buildProject(subject.index, subject.title, subject.points);
    case 'street':
      return buildStreet(subject.towers);
    case 'garden':
      return buildGarden(subject.groups);
    case 'school':
      return buildSchool(subject.count);
    case 'letter':
      return buildLetter();
  }
}
