import { BufferAttribute, BufferGeometry, CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';

import { type Curve, type Form, type Handle, radiusAt } from './shape';

/** How far a ring stands out of the wall, and half its width as a share of the height. */
const RING_OUT = 0.023;
const RING_WIDE = 0.0135;
const FLUTE_DEEP = 0.05;

/** One turn of the wheel at one height. `at` is the share of the height, which the glaze reads. */
type Row = { radius: number; y: number; at: number; isInside: number; bump: number };

type RowOptions = {
  rings?: readonly number[];
  /** How many heights are measured. The clay on the wheel changes all the time and gets fewer. */
  detail?: number;
};

/** The whole skin of a pot as one line: under the foot, up the wall, over the lip and down inside. */
export function toRows(curve: Curve, { rings = [], detail = 72 }: RowOptions = {}): Row[] {
  const { height, wall, depth } = curve;
  const foot = radiusAt(curve, 0);
  const row = (radius: number, y: number, isInside = 0, bump = 0): Row => ({
    radius: Math.max(0.0001, radius),
    y,
    at: y / height,
    isInside,
    bump,
  });

  const heights = Array.from({ length: detail }, (_, index) => 0.02 + (index / (detail - 1)) * 0.98);
  for (const ring of rings) {
    for (let step = -5; step <= 5; step++) heights.push(ring + (step / 5) * RING_WIDE * 1.15);
  }
  heights.sort((a, b) => a - b);

  const under = [row(0, 0.05), row(foot * 0.74, 0.05), row(foot * 0.8, 0.004), row(foot * 0.94, 0)];
  // The wall ends where the lip begins to curl over.
  const half = wall / 2;
  const edge = 1 - (half * 0.6) / height;
  const outside = heights
    .map((at) => Math.min(at, edge))
    .map((at) => {
      const away = Math.min(1, ...rings.map((ring) => Math.abs(at - ring) / RING_WIDE));
      const bump = (1 - away * away) ** 0.75;
      return row(radiusAt(curve, at) + bump * RING_OUT, at * height, 0, bump);
    });
  const top = radiusAt(curve, 1);
  const lip = Array.from({ length: 7 }, (_, index) => {
    const turn = (index / 6) * Math.PI;
    return row(top - half + Math.cos(turn) * half, height - half * 0.6 + Math.sin(turn) * half * 0.6);
  });
  // A lump is flat on top: its inside has no depth yet.
  const floor = 1 - depth * 0.95;
  const steps = Math.round(detail / 2);
  const inside = Array.from({ length: steps }, (_, index) => {
    const share = (index + 1) / steps;
    const at = edge + (Math.min(floor, edge) - edge) * share;
    const radius = (radiusAt(curve, at) - wall) * (depth < 0.02 ? 1 - share * 0.5 : 1);
    return row(radius, at * height, 1);
  });
  const last = inside.at(-1);
  const bottom = last ? [row(last.radius * 0.7, last.y - 0.012, 1), row(0, last.y - 0.015, 1)] : [];
  return [...under, ...outside, ...lip, ...inside, ...bottom];
}

/** How sharp the wall bends here: above 0 on an edge, where glaze runs thin, and below 0 in a corner. */
function readBends(rows: readonly Row[]): number[] {
  const REACH = 0.022;
  return rows.map((row, index) => {
    const find = (step: 1 | -1) => {
      let at = index;
      while (
        rows[at + step] &&
        Math.hypot((rows[at]?.radius ?? 0) - row.radius, (rows[at]?.y ?? 0) - row.y) < REACH
      )
        at += step;
      return rows[at] ?? row;
    };
    const [before, after] = [find(-1), find(1)];
    const [dr, dy] = [after.radius - before.radius, after.y - before.y];
    const long = Math.hypot(dr, dy) || 1;
    const [mr, my] = [row.radius - (before.radius + after.radius) / 2, row.y - (before.y + after.y) / 2];
    return Math.max(-1, Math.min(1, ((mr * dy - my * dr) / long / REACH) * 1.6));
  });
}

/** A skin that has been turned on the wheel. It can take another shape without being made again. */
export class PotGeometry extends BufferGeometry {
  private readonly rowCount: number;
  private readonly around: number;
  private readonly circle: Float32Array;

  constructor(
    rows: readonly Row[],
    around = 112,
    private readonly flutes = 0,
  ) {
    super();
    this.rowCount = rows.length;
    this.around = around;
    this.circle = Float32Array.from({ length: (around + 1) * 2 }, (_, index) => {
      const angle = (Math.floor(index / 2) / around) * Math.PI * 2;
      return index % 2 === 0 ? Math.cos(angle) : Math.sin(angle);
    });
    const count = rows.length * (around + 1);
    this.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    this.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
    this.setAttribute('pot', new BufferAttribute(new Float32Array(count * 4), 4));
    const faces: number[] = [];
    for (let row = 0; row < rows.length - 1; row++) {
      for (let turn = 0; turn < around; turn++) {
        const a = row * (around + 1) + turn;
        const b = a + around + 1;
        faces.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    this.setIndex(faces);
    this.turn(rows);
  }

  turn(rows: readonly Row[], withBends = true): void {
    if (rows.length !== this.rowCount) throw new Error('A pot keeps its number of rows');
    const position = this.getAttribute('position') as BufferAttribute;
    const normal = this.getAttribute('normal') as BufferAttribute;
    const pot = this.getAttribute('pot') as BufferAttribute;
    const bends = withBends ? readBends(rows) : null;
    let vertex = 0;
    rows.forEach((row, index) => {
      const before = rows[Math.max(0, index - 1)] ?? row;
      const after = rows[Math.min(rows.length - 1, index + 1)] ?? row;
      const [dr, dy] = [after.radius - before.radius, after.y - before.y];
      const long = Math.hypot(dr, dy) || 1;
      const [out, up] = [dy / long, -dr / long];
      const fluted = this.flutes > 0 && !row.isInside ? Math.max(0, Math.min(1, (row.at - 0.56) / 0.12)) : 0;
      const deep = fluted * Math.max(0, Math.min(1, (0.985 - row.at) / 0.05)) * FLUTE_DEEP;
      for (let turn = 0; turn <= this.around; turn++) {
        const [cos, sin] = [this.circle[turn * 2] ?? 1, this.circle[turn * 2 + 1] ?? 0];
        const wave = (turn / this.around) * Math.PI * this.flutes;
        const radius = row.radius - deep * (1 - Math.abs(Math.sin(wave)));
        const slant =
          deep === 0 ? 0 : (-deep * Math.cos(wave) * Math.sign(Math.sin(wave)) * this.flutes) / 2 / radius;
        position.setXYZ(vertex, cos * radius, row.y, sin * radius);
        const [nx, nz] = [out * cos - slant * sin, out * sin + slant * cos];
        const size = Math.hypot(nx, up, nz) || 1;
        normal.setXYZ(vertex, nx / size, up / size, nz / size);
        pot.setXYZW(vertex, row.at, row.isInside, row.bump, bends?.[index] ?? 0);
        vertex += 1;
      }
    });
    position.needsUpdate = normal.needsUpdate = pot.needsUpdate = true;
    this.computeBoundingSphere();
  }
}

/** A strap of clay pulled from the wall and pressed back on, a little flat like a real one. */
export function createHandle(curve: Curve, handle: Handle): BufferGeometry {
  const wallAt = (at: number, out: number) => new Vector3(radiusAt(curve, at) + out, at * curve.height, 0);
  const middle = (handle.from + handle.to) / 2;
  const reach = Math.max(radiusAt(curve, handle.from), radiusAt(curve, handle.to));
  const line = new CatmullRomCurve3([
    wallAt(handle.from, -0.04),
    new Vector3(reach + handle.out * 0.52, (handle.from * 0.82 + middle * 0.18) * curve.height, 0),
    new Vector3(reach + handle.out * 0.96, (middle * 0.88 + handle.from * 0.12) * curve.height, 0),
    new Vector3(reach + handle.out * 0.84, (middle * 0.3 + handle.to * 0.7) * curve.height, 0),
    new Vector3(radiusAt(curve, handle.to) + handle.out * 0.42, handle.to * curve.height * 1.005, 0),
    wallAt(handle.to, -0.04),
  ]);
  const tube = new TubeGeometry(line, 64, 0.052, 14);
  const position = tube.getAttribute('position');
  const normal = tube.getAttribute('normal');
  const pot = new Float32Array(position.count * 4);
  for (let index = 0; index < position.count; index++) {
    position.setZ(index, position.getZ(index) * 1.45);
    normal.setZ(index, normal.getZ(index) / 1.45);
    pot[index * 4] = position.getY(index) / curve.height;
  }
  tube.normalizeNormals();
  tube.setAttribute('pot', new BufferAttribute(pot, 4));
  tube.rotateY(-handle.side * Math.PI * 2);
  return tube;
}

/** A lid that sits over the lip, with a knob to lift it by. */
export function createLid(form: Form): PotGeometry {
  const { curve } = form;
  const rim = radiusAt(curve, 1) + 0.035;
  const top = curve.height;
  const row = (radius: number, y: number): Row => ({ radius, y: top + y, at: 1 + y, isInside: 0, bump: 0 });
  const dome = Array.from({ length: 16 }, (_, index) => {
    const turn = (index / 15) * Math.PI * 0.44;
    return row(rim * Math.cos(turn), 0.035 + Math.sin(turn) * 0.17);
  });
  const neck = rim * Math.cos(Math.PI * 0.44);
  const knob = Array.from({ length: 14 }, (_, index) => {
    const turn = -0.9 + (index / 13) * (Math.PI / 2 + 0.9);
    return row(Math.max(0.0001, 0.105 * Math.cos(turn)), 0.31 + Math.sin(turn) * 0.082);
  });
  return new PotGeometry([
    row(0.0001, 0.0),
    row(rim * 0.9, 0.0),
    row(rim * 0.98, 0.004),
    row(rim, 0.016),
    ...dome,
    row(neck * 0.62, 0.225),
    ...knob,
  ]);
}
