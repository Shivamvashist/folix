import type { Point } from './skin';

/**
 * The mask, as four plates of iron over a head: a face, and not a helmet. Every feature is a small
 * function of the place on the face: `x` across and `y` up, with the eyes just above 0.
 */
export const [CHIN, TOP] = [-1.33, 1];
/** How far around the head it reaches, in radians to either side. */
export const AROUND = 1.3;

/** The four plates a mask is made of. The nose hangs on the brow, the mouth on the chin. */
export const PLATES = ['brow', 'left', 'right', 'mouth'] as const;
export type Plate = (typeof PLATES)[number];

export type Line = readonly (readonly [number, number])[];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number, from: number, to: number) => {
  const share = clamp((value - from) / (to - from));
  return share * share * (3 - 2 * share);
};
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const bump = (value: number, wide: number) => Math.exp(-((value / wide) ** 2));
/** From 0 outside to 1 inside, over a short bevel. */
const into = (inside: number, bevel: number) => ease(inside, -bevel, bevel);

/** The head from the chin to the crown: how high, how wide and how deep. */
const HEAD = [
  [-1.35, 0.25, 0.6],
  [-1.2, 0.31, 0.665],
  [-1.02, 0.41, 0.71],
  [-0.72, 0.57, 0.75],
  [-0.36, 0.69, 0.77],
  [0.0, 0.75, 0.79],
  [0.36, 0.75, 0.81],
  [0.7, 0.68, 0.75],
  [0.95, 0.54, 0.58],
  [1.16, 0.32, 0.3],
] as const;

/** A smooth line through the rows of `HEAD`. */
function readHead(y: number): { wide: number; deep: number } {
  const after = HEAD.findIndex(([height]) => height > y);
  const at = after < 1 ? (after === 0 ? 1 : HEAD.length - 1) : after;
  const row = (index: number) => HEAD[Math.min(HEAD.length - 1, Math.max(0, index))] ?? HEAD[0];
  const [a, b, c, d] = [row(at - 2), row(at - 1), row(at), row(at + 1)];
  const span = c[0] - b[0];
  const t = clamp((y - b[0]) / span);
  const read = (part: 1 | 2) => {
    const from = ((c[part] - a[part]) / (c[0] - a[0])) * span;
    const to = ((d[part] - b[part]) / (d[0] - b[0])) * span;
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * b[part] +
      (t3 - 2 * t2 + t) * from +
      (3 * t2 - 2 * t3) * c[part] +
      (t3 - t2) * to
    );
  };
  return { wide: read(1), deep: read(2) };
}

/** An outline with straight sides, and the box around it. */
type Shape = { line: Line; box: readonly [number, number, number, number] };

function toShape(line: Line): Shape {
  const [xs, ys] = [line.map(([x]) => x), line.map(([, y]) => y)];
  return { line, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}
/** The same on both sides of the face, from its right half. */
const toWhole = (half: Line): Shape =>
  toShape([...half, ...half.map(([x, y]) => [-x, y] as const).reverse()]);

/** How far inside an outline a place is. Below 0 is outside, and far away it is only roughly right. */
function readInside({ line, box }: Shape, x: number, y: number): number {
  const away = Math.max(box[0] - x, x - box[2], box[1] - y, y - box[3]);
  if (away > 0.12) return -away;
  let near = Infinity;
  let isIn = false;
  for (let index = 0, last = line.length - 1; index < line.length; last = index++) {
    const [[ax, ay], [bx, by]] = [line[index] ?? [0, 0], line[last] ?? [0, 0]];
    const [ex, ey, px, py] = [bx - ax, by - ay, x - ax, y - ay];
    const share = clamp((px * ex + py * ey) / (ex * ex + ey * ey || 1));
    near = Math.min(near, (px - ex * share) ** 2 + (py - ey * share) ** 2);
    if (ay > y !== by > y && x < (ex * (y - ay)) / (by - ay) + ax) isIn = !isIn;
  }
  return isIn ? Math.sqrt(near) : -Math.sqrt(near);
}

/** The opening for an eye: straight sides, high at the temple, pulled down towards the nose. */
export const EYE_LINE: Line = [
  [0.17, 0.108],
  [0.3, 0.19],
  [0.45, 0.254],
  [0.622, 0.272],
  [0.638, 0.23],
  [0.606, 0.082],
  [0.255, 0.004],
  [0.2, 0.056],
];
/** The middle of an eye. */
export const EYE = { x: 0.39, y: 0.142 } as const;

/** Where the two plates over the eyes meet the forehead. */
export const BROW_LINE: Line = [
  [0.09, 0.13],
  [0.078, 0.235],
  [0.127, 0.347],
  [0.385, 0.57],
  [0.45, 0.7],
  [0.52, 0.95],
];
/** The plate let into the top of the forehead. */
export const CREST_LINE: Line = [
  [0, 0.612],
  [0.112, 0.612],
  [0.155, 0.645],
  [0.26, 0.84],
  [0.3, 1.2],
];
export const HOLLOW_LINE: Line = [
  [0.675, -0.235],
  [0.53, -0.27],
  [0.475, -0.36],
  [0.445, -0.5],
  [0.43, -0.64],
  [0.462, -0.7],
  [0.575, -0.575],
  [0.638, -0.4],
];
const MOUTH_LINE: Line = [
  [0, -0.612],
  [0.285, -0.617],
  [0.372, -0.735],
  [0.397, -0.9],
  [0.325, -1.02],
  [0.31, -1.16],
  [0.215, -1.262],
  [0, -1.268],
];
export const OPENING_LINE: Line = [
  [0, -0.63],
  [0.268, -0.636],
  [0.355, -0.79],
  [0.262, -0.772],
  [0, -0.766],
];
export const GRILLE_LINE: Line = [
  [0, -0.652],
  [0.185, -0.654],
  [0.23, -0.7],
  [0.205, -0.744],
  [0, -0.75],
];
const CORNER_LINE: Line = [
  [0.352, -0.81],
  [0.374, -0.9],
  [0.31, -1.0],
  [0.214, -0.882],
  [0.262, -0.79],
];
const CHIN_LINE: Line = [
  [0, -0.89],
  [0.198, -0.89],
  [0.29, -1.2],
  [0.26, -1.5],
];

const EYES = toShape(EYE_LINE);
const BROWS = toShape([...BROW_LINE, [1.1, 0.95], [1.1, 0.05], [0.2, 0.05]]);
const CREST = toWhole(CREST_LINE);
const HOLLOW = toShape(HOLLOW_LINE);
const MOUTH = toWhole(MOUTH_LINE);
const OPENING = toWhole(OPENING_LINE);
const GRILLE = toWhole(GRILLE_LINE);
const CORNER = toShape(CORNER_LINE);
const CHIN_BLOCK = toWhole(CHIN_LINE);

/** Where the brow ends and the cheeks begin. It runs through the openings, so only its ends are seen. */
export const browAt = (ax: number) => 0.108 + 0.2 * clamp((ax - 0.17) / 0.46) * 0.5;
/** The upper edge of the opening for an eye. */
const lidAt = (ax: number) => (ax < 0.45 ? 0.108 + (ax - 0.17) * 0.52 : 0.254 + (ax - 0.45) * 0.1);
/** Half the width of the nose, from its root to its wings. */
const noseAt = (y: number) => (y > -0.02 ? 0.095 - (y + 0.02) * 0.2 : 0.095 + (-0.02 - y) * 0.345);

/** How far inside the nose a place is: a wedge that ends in a point below. */
const readNose = (ax: number, y: number) => Math.min((noseAt(y) - ax) * 0.94, (y + 0.468 - ax * 0.48) * 0.9);

/** How far it is to the edge of the nearest eye. Below 0 is inside. */
export const readEye = (x: number, y: number) => -readInside(EYES, Math.abs(x), y);

/** Two slits in the grille behind the lips. */
function readSlits(x: number, y: number): number {
  const ax = Math.abs(x);
  const slit = (at: number, half: number, size: number) => Math.hypot(Math.max(0, ax - half), y - at) - size;
  return Math.min(slit(-0.677, 0.14, 0.0095), slit(-0.722, 0.155, 0.0105));
}

/** How far inside a plate a place is. Below 0 belongs to another one. */
export function readPlate(plate: Plate, x: number, y: number): number {
  const ax = Math.abs(x);
  const brow = Math.max(y - browAt(ax), readNose(ax, y));
  const mouth = readInside(MOUTH, x, y);
  // The lower edge of the jaw rises from the chin to the ear.
  const jaw = (y + 1.16 - Math.max(0, ax - 0.3) * 1.35) * 0.75;
  switch (plate) {
    case 'brow':
      return brow;
    case 'mouth':
      return mouth;
    default:
      // The two cheeks touch under the nose: nobody should see that they are two.
      return Math.min(-brow, -mouth, jaw, (plate === 'left' ? -x : x) + 0.0036);
  }
}

/** How far it is to the nearest opening of the mask. */
export const readHole = (x: number, y: number) => Math.min(readEye(x, y), readSlits(x, y));

/** The part around the mouth stands forward of the rest, as in every face. */
const readMuzzle = (ax: number, y: number) => 0.05 * bump(ax, 0.36) * bump(y + 0.68, 0.36);

function readBrow(ax: number, y: number): number {
  // Two heavy plates fall forward until they hang over the eyes, and flatten at the temples.
  const plate = into(readInside(BROWS, ax, y), 0.009);
  const fall = clamp(1 - (y - lidAt(ax)) / 0.34);
  const brow = 0.026 + 0.092 * fall ** 1.2 * (1 - 0.72 * ease(ax, 0.42, 0.72));
  const forehead = 0.012 + 0.02 * bump(ax, 0.2) + 0.016 * into(readInside(CREST, ax, y), 0.007);
  const above = mix(forehead, brow, plate);
  // The nose: two flat sides that meet in an edge, cut off below.
  const long = clamp((0.15 - y) / 0.56);
  const [ridge, foot] = [0.066 + 0.205 * long, 0.016 + 0.05 * long];
  const across = clamp(Math.sqrt(ax * ax + 0.00016) / noseAt(y));
  const under = ease((y + 0.468 - ax * 0.48) * 0.9, 0.004, 0.05);
  const nose = mix(-0.005, mix(ridge, foot, across), under) + readMuzzle(ax, y) * 0.6;
  // It begins as a point between the brows.
  return mix(nose, above, ease(y, 0.13 - ax * 0.7, 0.2 - ax * 0.7));
}

function readCheek(ax: number, y: number): number {
  const eye = readEye(ax, y);
  // A frame of its own around each eye, deep under the brow.
  const frame = -0.014 + 0.014 * clamp(eye / 0.05);
  const apple = 0.07 * bump(ax - 0.4, 0.24) * bump(y + 0.16, 0.17);
  let out = 0.02 + apple + readMuzzle(ax, y);
  // From the wing of the nose to the corner of the mouth it folds back.
  const fold = ax - (0.225 + Math.max(0, -0.36 - y) * 0.5);
  out += 0.03 * (1 - ease(fold, -0.02, 0.05)) * ease(-y, 0.34, 0.46);
  // A rim along the upper lip.
  out += 0.016 * bump(readInside(MOUTH, ax, y) + 0.018, 0.013) * ease(-y, 0.5, 0.58);
  // Under the cheekbone the iron is cut away. Ribs stand in there, and a rail runs outside.
  const hollow = readInside(HOLLOW, ax, y);
  out += 0.026 * bump(hollow + 0.022, 0.02);
  const rib = Math.max(0, Math.sin((ax + y * 0.3 - 0.36) * 92)) ** 0.7;
  out -= into(hollow, 0.013) * (0.115 - 0.05 * rib * into(hollow - 0.014, 0.008));
  // The corner of the jaw.
  out += 0.03 * bump(ax - 0.47, 0.12) * bump(y + 0.86, 0.16);
  return mix(frame, out, ease(eye, 0.047, 0.059));
}

function readMouth(ax: number, y: number): number {
  const muzzle = 0.054 + readMuzzle(ax, y);
  // The lower lip leans out, and the block of the chin leans out further, until it folds under.
  let out = muzzle + 0.012 * bump(y + 0.822, 0.045);
  const down = clamp((-0.89 - y) / 0.29);
  out += into(readInside(CHIN_BLOCK, ax, y), 0.014) * (0.012 + 0.085 * down);
  out -= 0.016 * into(readInside(CORNER, ax, y), 0.012);
  out -= 0.17 * clamp((-1.165 + ax * 0.1 - y) / 0.1);
  // Behind the lips there is a grille, and behind that the light.
  out -= 0.145 * into(readInside(OPENING, ax, y), 0.012);
  return out + 0.07 * into(readInside(GRILLE, ax, y), 0.011);
}

/** How far the iron of a plate stands out of the plain head. `edge` is how far it is to its edge. */
export function readRelief(plate: Plate, x: number, y: number, edge: number): number {
  const ax = Math.abs(x);
  const out = plate === 'brow' ? readBrow(ax, y) : plate === 'mouth' ? readMouth(ax, y) : readCheek(ax, y);
  // Every edge is taken down round, those of the openings a little less.
  const round = (far: number, size: number) => {
    const near = 1 - clamp(far / size);
    return size * (1 - Math.sqrt(1 - near * near));
  };
  // Beside and under the nose the plates look like one sheet, and the cut is only a hair.
  const isFine = ax < 0.215 && y < 0.09 && y > -0.6;
  const rounded = round(edge, isFine ? 0.004 : 0.015);
  return out - rounded - round(readSlits(x, y), 0.008) - round(readEye(x, y), 0.011);
}

/** Puts a place into the world: `angle` around the head, `y` up, and `out` of the plain head. */
export function toHead(angle: number, y: number, out: number): Point {
  const { wide, deep } = readHead(y);
  return [Math.sin(angle) * (wide + out), y, Math.cos(angle) ** 0.8 * deep + out * Math.cos(angle * 0.6)];
}

/** How far across the face a place around the head is. */
export const toAcross = (angle: number, y: number) => Math.sin(angle) * readHead(y).wide;
/** The other way around. */
export const toAngle = (x: number, y: number) =>
  Math.asin(Math.min(0.99, Math.max(-0.99, x / readHead(y).wide)));
