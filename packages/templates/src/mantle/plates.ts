import { BufferAttribute, BufferGeometry } from 'three';

import { pause } from '../three/pause';
import { AROUND, CHIN, type Plate, readHole, readPlate, readRelief, toAcross, toHead, TOP } from './visage';

const [ACROSS, UP] = [264, 300];
/** Air between two plates, and how thick the iron is. */
const [GAP, THICK] = [0.0045, 0.055];
/** How many steps of the grid count as near, to tell a hollow from an edge. */
const REACH = 5;

/** What the iron knows about a place: hollow, worn, how far across the face, and how far to the edge. */
const PARTS = 4;

/** After this many rows of the grid the page gets a turn. */
const ROWS_AT_ONCE = 75;

type Corner = { place: number[]; normal: number[]; wear: number[]; inside: number };

/**
 * One plate, cut out of the sheet along its own outline: with walls as thick as the iron, and with
 * `wear` for every corner, so that dirt stays in the hollows and edges are rubbed bright. It is a lot of
 * work, so it is done in pieces.
 */
export async function createPlateGeometry(plate: Plate): Promise<BufferGeometry> {
  const row = ACROSS + 1;
  const count = row * (UP + 1);
  const [inside, relief, across] = [
    new Float32Array(count),
    new Float32Array(count),
    new Float32Array(count),
  ];
  const place = new Float32Array(count * 3);
  for (let j = 0; j <= UP; j++) {
    if (j > 0 && j % ROWS_AT_ONCE === 0) await pause();
    const y = CHIN + (j / UP) * (TOP - CHIN);
    for (let i = 0; i <= ACROSS; i++) {
      const angle = ((i / ACROSS) * 2 - 1) * AROUND;
      const x = toAcross(angle, y);
      const at = j * row + i;
      const edge = readPlate(plate, x, y) - GAP;
      across[at] = x;
      inside[at] = Math.min(edge, readHole(x, y));
      if (edge < -0.12) continue;
      relief[at] = readRelief(plate, x, y, edge);
      place.set(toHead(angle, y, relief[at]), at * 3);
    }
  }
  await pause();
  const normal = readNormals(place, inside, row);
  const wear = readWear(relief, inside, row);
  await pause();

  const [places, normals, wears, faces]: [number[], number[], number[], number[]] = [[], [], [], []];
  const add = ({ place: at, normal: way, wear: worn }: Corner) => {
    places.push(...at);
    normals.push(...way);
    wears.push(...worn);
    return places.length / 3 - 1;
  };
  const corner = (at: number): Corner => ({
    place: [...place.subarray(at * 3, at * 3 + 3)],
    normal: [...normal.subarray(at * 3, at * 3 + 3)],
    wear: [wear[at * 2] ?? 0, wear[at * 2 + 1] ?? 0, across[at] ?? 0, Math.max(0, inside[at] ?? 0)],
    inside: inside[at] ?? 0,
  });
  const kept = new Map<number, number>();
  const keep = (at: number) => {
    const known = kept.get(at);
    if (known !== undefined) return known;
    const made = add(corner(at));
    kept.set(at, made);
    return made;
  };

  const cut = (corners: readonly [number, number, number]) => {
    const signs = corners.map((at) => (inside[at] ?? -1) > 0);
    if (signs.every(Boolean)) {
      faces.push(...corners.map(keep));
      return;
    }
    if (!signs.some(Boolean)) return;
    // Walks around the triangle, and keeps what is inside. Two new corners lie on the outline.
    const [ring, rim]: [number[], Corner[]] = [[], []];
    corners.forEach((at, index) => {
      const next = corners[(index + 1) % 3] ?? at;
      if (signs[index]) ring.push(keep(at));
      if (signs[index] !== signs[(index + 1) % 3]) {
        const between = blend(corner(at), corner(next));
        rim.push(between);
        ring.push(add(between));
      }
    });
    for (let index = 2; index < ring.length; index++)
      faces.push(ring[0] ?? 0, ring[index - 1] ?? 0, ring[index] ?? 0);
    const [from, to] = signs[0] ? [rim[0], rim[1]] : [rim[1], rim[0]];
    if (from && to) wall(from, to);
  };
  /** The side of the iron that is seen in a gap. */
  const wall = (from: Corner, to: Corner) => {
    const [ax, ay, az] = from.place.map((value, axis) => (to.place[axis] ?? 0) - value);
    const [nx, ny, nz] = from.normal;
    const way = [
      (ay ?? 0) * (nz ?? 0) - (az ?? 0) * (ny ?? 0),
      (az ?? 0) * (nx ?? 0) - (ax ?? 0) * (nz ?? 0),
      (ax ?? 0) * (ny ?? 0) - (ay ?? 0) * (nx ?? 0),
    ];
    const long = Math.hypot(...way) || 1;
    const out = way.map((value) => value / long);
    const deep = (it: Corner): Corner => ({
      ...it,
      place: it.place.map((value, axis) => value - (it.normal[axis] ?? 0) * THICK),
      normal: out,
      wear: [1, 0, it.wear[2] ?? 0, 0],
    });
    const top = (it: Corner): Corner => ({ ...it, normal: out, wear: [0.2, 0.4, it.wear[2] ?? 0, 0] });
    const [a, b, c, d] = [add(top(from)), add(top(to)), add(deep(to)), add(deep(from))];
    faces.push(a, c, b, a, d, c);
  };
  for (let j = 0; j < UP; j++) {
    for (let i = 0; i < ACROSS; i++) {
      const a = j * row + i;
      const b = a + row;
      cut([a, a + 1, b]);
      cut([b, a + 1, b + 1]);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(places), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute('wear', new BufferAttribute(new Float32Array(wears), PARTS));
  geometry.setIndex(faces);
  await pause();
  return geometry;
}

/** The place between two corners where the outline runs through. */
function blend(from: Corner, to: Corner): Corner {
  const share = from.inside / (from.inside - to.inside);
  const mix = (a: number[], b: number[]) =>
    a.map((value, index) => value + ((b[index] ?? 0) - value) * share);
  const normal = mix(from.normal, to.normal);
  const long = Math.hypot(...normal) || 1;
  const wear = mix(from.wear, to.wear);
  return {
    place: mix(from.place, to.place),
    normal: normal.map((value) => value / long),
    wear: [wear[0] ?? 0, wear[1] ?? 0, wear[2] ?? 0, 0],
    inside: 0,
  };
}

/** Smooth normals of the whole sheet, before it is cut: an outline leaves no marks on them. */
function readNormals(place: Float32Array, inside: Float32Array, row: number): Float32Array {
  const normal = new Float32Array(place.length);
  const count = inside.length;
  const read = (at: number) => place[at] ?? 0;
  for (let at = 0; at < count; at++) {
    if ((inside[at] ?? -1) < -0.05) continue;
    const i = at % row;
    const [left, right] = [i > 0 ? at - 1 : at, i < row - 1 ? at + 1 : at];
    const [low, high] = [at >= row ? at - row : at, at + row < count ? at + row : at];
    const [r, l, h, d] = [right * 3, left * 3, high * 3, low * 3];
    const ux = read(r) - read(l);
    const uy = read(r + 1) - read(l + 1);
    const uz = read(r + 2) - read(l + 2);
    const vx = read(h) - read(d);
    const vy = read(h + 1) - read(d + 1);
    const vz = read(h + 2) - read(d + 2);
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    const long = Math.hypot(x, y, z) || 1;
    normal[at * 3] = x / long;
    normal[at * 3 + 1] = y / long;
    normal[at * 3 + 2] = z / long;
  }
  return normal;
}

/** Eight places around one, `reach` steps away: how far across the grid, and how far up. */
function getRing(reach: number): (readonly [across: number, up: number])[] {
  const aslant = 0.7;
  const ways = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [aslant, aslant],
    [-aslant, aslant],
    [aslant, -aslant],
    [-aslant, -aslant],
  ] as const;
  return ways.map(([across, up]) => [Math.round(across * reach), Math.round(up * reach)]);
}

/**
 * Hollow and worn: a place that lies lower than the ones around it, or higher. This runs for every place
 * of the grid, so it makes no lists on its way.
 */
function readWear(relief: Float32Array, inside: Float32Array, row: number): Float32Array {
  const wear = new Float32Array(relief.length * 2);
  const rows = relief.length / row;
  const [close, wide] = [getRing(2), getRing(REACH * 2)];
  const around = (ring: typeof close, i: number, j: number, own: number) => {
    let sum = 0;
    for (const way of ring) {
      const x = Math.min(row - 1, Math.max(0, i + way[0]));
      const y = Math.min(rows - 1, Math.max(0, j + way[1]));
      const other = y * row + x;
      sum += (inside[other] ?? -1) > -0.05 ? (relief[other] ?? 0) : own;
    }
    return sum / 8 - own;
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < row; i++) {
      const at = j * row + i;
      if ((inside[at] ?? -1) < -0.03) continue;
      const own = relief[at] ?? 0;
      const near = around(close, i, j, own);
      const far = around(wide, i, j, own);
      wear[at * 2] = Math.min(1, Math.max(0, near * 130) + Math.max(0, far * 26));
      wear[at * 2 + 1] = Math.min(1, Math.max(0, -near * 170) + Math.max(0, -far * 9));
    }
  }
  return soften(soften(wear, row), row);
}

/** The grid must not show in the wear: every place takes a share of the ones next to it. */
function soften(wear: Float32Array, row: number): Float32Array {
  return wear.map((own, index) => {
    const read = (at: number) => wear[at] ?? own;
    const beside = read(index - 2) + read(index + 2) + read(index - row * 2) + read(index + row * 2);
    return own * 0.4 + beside * 0.15;
  });
}
