/**
 * The shapes of the pots, as plain numbers. A pot is a curve that a wheel has turned: for every share
 * of its height, how far the wall is from the middle. Nothing here draws.
 */

/** A share of the height from 0 (foot) to 1 (lip), and the radius there. */
type Knot = readonly [at: number, radius: number];

export type Curve = {
  height: number;
  /** The radius at evenly spaced heights, `STEPS + 1` of them. */
  radii: Float32Array;
  /** How thick the wall is. */
  wall: number;
  /** How far down it is hollow: 0 is a solid lump, 1 is hollow down to the floor. */
  depth: number;
};

export const STEPS = 64;

/** A smooth line through the knots that never swings past them, so a pot has no dents nobody made. */
export function smooth(knots: readonly Knot[], at: number): number {
  const last = knots.length - 1;
  let index = 0;
  while (index < last - 1 && at > (knots[index + 1]?.[0] ?? 1)) index += 1;
  const slope = (from: number): number => {
    const [a, b] = [knots[from], knots[from + 1]];
    return a && b ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
  };
  const tangent = (of: number): number => {
    if (of === 0) return slope(0);
    if (of === last) return slope(last - 1);
    const [before, after] = [slope(of - 1), slope(of)];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const [from, to] = [knots[index] ?? [0, 0], knots[index + 1] ?? [1, 0]];
  const wide = to[0] - from[0];
  const s = Math.min(1, Math.max(0, (at - from[0]) / wide));
  const [s2, s3] = [s * s, s * s * s];
  return (
    (2 * s3 - 3 * s2 + 1) * from[1] +
    (s3 - 2 * s2 + s) * wide * tangent(index) +
    (3 * s2 - 2 * s3) * to[1] +
    (s3 - s2) * wide * tangent(index + 1)
  );
}

function toCurve(height: number, wall: number, depth: number, knots: readonly Knot[]): Curve {
  return {
    height,
    wall,
    depth,
    radii: Float32Array.from({ length: STEPS + 1 }, (_, step) => smooth(knots, step / STEPS)),
  };
}

/** The radius between two of the measured heights. */
export function radiusAt(curve: Curve, at: number): number {
  const place = Math.min(1, Math.max(0, at)) * STEPS;
  const low = Math.min(STEPS - 1, Math.floor(place));
  const [from, to] = [curve.radii[low] ?? 0, curve.radii[low + 1] ?? 0];
  return from + (to - from) * (place - low);
}

/** What a lump of clay goes through on the wheel, in the order a potter does it. */
const THROWING: readonly Curve[] = [
  toCurve(0.84, 0.03, 0, [
    [0, 0.62],
    [0.2, 0.72],
    [0.5, 0.66],
    [0.75, 0.5],
    [0.92, 0.28],
    [1, 0.045],
  ]),
  // Centred: pressed flat and running true.
  toCurve(0.52, 0.2, 0, [
    [0, 0.78],
    [0.4, 0.83],
    [0.85, 0.79],
    [1, 0.7],
  ]),
  // Opened with two thumbs.
  toCurve(0.66, 0.24, 0.82, [
    [0, 0.76],
    [0.4, 0.8],
    [0.85, 0.77],
    [1, 0.71],
  ]),
  // The walls pulled up.
  toCurve(1.42, 0.11, 1, [
    [0, 0.6],
    [0.3, 0.58],
    [0.7, 0.5],
    [1, 0.49],
  ]),
  // A belly from the inside, and the neck closed in.
  toCurve(1.72, 0.055, 1, [
    [0, 0.4],
    [0.05, 0.44],
    [0.3, 0.66],
    [0.55, 0.77],
    [0.72, 0.66],
    [0.86, 0.36],
    [0.93, 0.29],
    [1, 0.35],
  ]),
];

export const THROWN = THROWING.length - 1;

/** The clay at any moment of the throwing: 0 is the lump, `THROWN` the finished pot. */
export function throwPot(progress: number): Curve {
  const place = Math.min(THROWN, Math.max(0, progress));
  const low = Math.min(THROWN - 1, Math.floor(place));
  const [from, to] = [THROWING[low], THROWING[low + 1]];
  if (!from || !to) throw new Error('There is no such moment');
  const share = place - low;
  const eased = share * share * (3 - 2 * share);
  const mix = (a: number, b: number) => a + (b - a) * eased;
  return {
    height: mix(from.height, to.height),
    wall: mix(from.wall, to.wall),
    depth: mix(from.depth, to.depth),
    radii: from.radii.map((radius, step) => mix(radius, to.radii[step] ?? radius)),
  };
}

/** What a hand has done to the clay: a share more or less at every height, and how much taller. */
export type Touch = { dents: Float32Array; stretch: number };

export const untouched = (): Touch => ({ dents: new Float32Array(STEPS + 1), stretch: 1 });

const MOST_IN = -0.46;
const MOST_OUT = 0.5;
/** How much of the wall gives with a finger, as a share of the height. */
const REACH = 0.13;

/** Presses the clay in (below 0) or pulls it out at one height. Clay cannot get torn or fall over. */
export function press(touch: Touch, at: number, by: number, pull = 0): void {
  for (let step = 0; step <= STEPS; step++) {
    const away = (step / STEPS - at) / REACH;
    const next = (touch.dents[step] ?? 0) + by * Math.exp(-away * away);
    touch.dents[step] = Math.min(MOST_OUT, Math.max(MOST_IN, next));
  }
  touch.stretch = Math.min(1.22, Math.max(0.74, touch.stretch + pull));
}

/** The clay with the marks of a hand on it. `hold` fades them in as the walls get thin enough. */
export function shaped(curve: Curve, touch: Touch, hold = 1): Curve {
  return {
    ...curve,
    height: curve.height * (1 + (touch.stretch - 1) * hold),
    radii: curve.radii.map((radius, step) => {
      // The foot stands on the wheel and hardly gives.
      const give = Math.min(1, step / (STEPS * 0.12));
      return Math.max(0.12, radius * (1 + (touch.dents[step] ?? 0) * hold * give));
    }),
  };
}

export type Handle = {
  /** Where it leaves the wall and where it comes back, as shares of the height. */
  from: number;
  to: number;
  /** How far it stands out from the wall. */
  out: number;
  /** The side it is on, in turns. */
  side: number;
};

export type Form = {
  curve: Curve;
  handles: readonly Handle[];
  /** Pressed in from the lip to the foot by hand, this many times around. */
  flutes: number;
  /** A lid with a knob. */
  hasLid: boolean;
  /** The stretch of wall where rings sit, as shares of the height. */
  rings: readonly [from: number, to: number];
};

const form = (
  height: number,
  wall: number,
  rings: Form['rings'],
  knots: readonly Knot[],
  rest: Partial<Pick<Form, 'handles' | 'flutes' | 'hasLid'>> = {},
): Form => ({
  curve: toCurve(height, wall, 1, knots),
  rings,
  handles: [],
  flutes: 0,
  hasLid: false,
  ...rest,
});

/** The shapes a project can take. Told apart by their outline alone, and in an order that varies. */
export const FORMS: readonly Form[] = [
  // A tall bottle with a narrow neck.
  form(
    1.95,
    0.05,
    [0.12, 0.56],
    [
      [0, 0.4],
      [0.04, 0.45],
      [0.2, 0.62],
      [0.38, 0.65],
      [0.56, 0.46],
      [0.68, 0.22],
      [0.88, 0.17],
      [0.97, 0.21],
      [1, 0.26],
    ],
  ),
  // A moon jar.
  form(
    1.5,
    0.05,
    [0.2, 0.8],
    [
      [0, 0.42],
      [0.05, 0.45],
      [0.25, 0.77],
      [0.5, 0.89],
      [0.75, 0.77],
      [0.92, 0.45],
      [0.955, 0.42],
      [1, 0.46],
    ],
  ),
  // A jug.
  form(
    1.72,
    0.05,
    [0.14, 0.62],
    [
      [0, 0.46],
      [0.05, 0.5],
      [0.28, 0.67],
      [0.48, 0.64],
      [0.7, 0.42],
      [0.84, 0.36],
      [1, 0.46],
    ],
    { handles: [{ from: 0.36, to: 0.88, out: 0.42, side: 0 }] },
  ),
  // A wide bowl on a foot.
  form(
    0.98,
    0.055,
    [0.3, 0.86],
    [
      [0, 0.36],
      [0.1, 0.34],
      [0.16, 0.42],
      [0.4, 0.78],
      [0.7, 0.98],
      [1, 1.06],
    ],
  ),
  // A jar with a lid.
  form(
    1.38,
    0.055,
    [0.14, 0.78],
    [
      [0, 0.52],
      [0.05, 0.57],
      [0.3, 0.72],
      [0.6, 0.76],
      [0.82, 0.66],
      [0.94, 0.52],
      [1, 0.5],
    ],
    { hasLid: true },
  ),
  // A double gourd.
  form(
    1.82,
    0.05,
    [0.1, 0.5],
    [
      [0, 0.42],
      [0.05, 0.47],
      [0.26, 0.71],
      [0.46, 0.55],
      [0.56, 0.36],
      [0.72, 0.45],
      [0.86, 0.32],
      [0.95, 0.17],
      [1, 0.2],
    ],
  ),
  // Two handles.
  form(
    1.8,
    0.05,
    [0.2, 0.68],
    [
      [0, 0.34],
      [0.05, 0.36],
      [0.12, 0.33],
      [0.36, 0.6],
      [0.6, 0.7],
      [0.76, 0.5],
      [0.86, 0.29],
      [0.95, 0.29],
      [1, 0.38],
    ],
    {
      handles: [
        { from: 0.68, to: 0.93, out: 0.34, side: 0 },
        { from: 0.68, to: 0.93, out: 0.34, side: 0.5 },
      ],
    },
  ),
  // A tall cylinder, waisted, with flutes under the lip.
  form(
    1.7,
    0.055,
    [0.1, 0.5],
    [
      [0, 0.52],
      [0.04, 0.56],
      [0.3, 0.53],
      [0.55, 0.47],
      [0.8, 0.5],
      [1, 0.62],
    ],
    { flutes: 18 },
  ),
];

/** The form of a project. They follow each other in turn, so two that are close never look alike. */
export function getForm(index: number): Form {
  const form = FORMS[index % FORMS.length];
  if (!form) throw new Error('There are no forms');
  return form;
}

/** The heights of the rings on a form, from the lip down: the first point of a list is the top ring. */
export function getRings(rings: Form['rings'], count: number): number[] {
  const [low, high] = rings;
  if (count <= 0) return [];
  if (count === 1) return [low + (high - low) * 0.62];
  // Few rings stay together near the shoulder. Many share the whole wall.
  const gap = Math.min(0.1, (high - low) / (count - 1));
  return Array.from({ length: count }, (_, index) => high - index * gap);
}

/** The outline of a pot as an SVG path, for where nothing can be drawn in three dimensions. */
export function toOutline(curve: Curve, size: number): string {
  const steps = Array.from({ length: STEPS / 2 + 1 }, (_, index) => index / (STEPS / 2));
  const point = (at: number, side: number) =>
    `${(side * radiusAt(curve, at) * size).toFixed(1)} ${(-at * curve.height * size).toFixed(1)}`;
  const right = steps.map((at) => point(at, 1));
  const left = [...steps].reverse().map((at) => point(at, -1));
  return `M${[...right, ...left].join('L')}Z`;
}
