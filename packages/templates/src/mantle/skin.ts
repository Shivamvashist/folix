import { BufferAttribute, BufferGeometry } from 'three';

export type Point = [x: number, y: number, z: number];

/** A sheet over two directions, each 0 to 1. The function says where every place of it hangs or lies. */
export function createSkin(
  columns: number,
  rows: number,
  place: (u: number, v: number) => Point,
): BufferGeometry {
  const position = new Float32Array((columns + 1) * (rows + 1) * 3);
  const uv = new Float32Array((columns + 1) * (rows + 1) * 2);
  let vertex = 0;
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const [u, v] = [column / columns, row / rows];
      position.set(place(u, v), vertex * 3);
      uv.set([u, v], vertex * 2);
      vertex += 1;
    }
  }
  const faces: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      faces.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const skin = new BufferGeometry();
  skin.setAttribute('position', new BufferAttribute(position, 3));
  skin.setAttribute('uv', new BufferAttribute(uv, 2));
  skin.setIndex(faces);
  skin.computeVertexNormals();
  return skin;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const step = (value: number, from: number, to: number) => {
  const share = clamp((value - from) / (to - from));
  return share * share * (3 - 2 * share);
};

/**
 * A plate of iron over a body: it stands off by `lift`, its edge rolls in all around, and a bead runs
 * along the edge as an armourer hammers one to make it stiff.
 */
export function createPlateSkin(
  columns: number,
  rows: number,
  body: (u: number, v: number, lift: number) => Point,
  {
    lift = 0.05,
    edge = 0.07,
    keel,
  }: { lift?: number; edge?: number; keel?: (u: number, v: number) => number } = {},
): BufferGeometry {
  const skin = createSkin(columns, rows, (u, v) => {
    // More rows where the edge turns, or it would be a corner.
    const [s, t] = [spread(u), spread(v)];
    const near = Math.min(s, 1 - s, t, 1 - t) / edge;
    const roll = near >= 1 ? 1 : Math.sqrt(1 - (1 - near) ** 2);
    const bead = Math.exp(-(((near - 0.75) / 0.34) ** 2)) * 0.35;
    return body(s, t, lift * (roll + bead) + (keel?.(s, t) ?? 0) * step(near, 0, 1.4));
  });
  addWear(skin, columns, (u, v) => {
    const [s, t] = [spread(u), spread(v)];
    const near = Math.min(s, 1 - s, t, 1 - t) / edge;
    return 1 - step(Math.abs(near - 1.32), 0.08, 0.17);
  });
  return skin;
}

/**
 * Tells the iron where it is hollow and where it is worn, from the bend of the sheet around every place,
 * and where gold is laid into it.
 */
export function addWear(
  skin: BufferGeometry,
  columns: number,
  inlay: (u: number, v: number) => number,
): void {
  const [place, normal] = [skin.getAttribute('position'), skin.getAttribute('normal')];
  const row = columns + 1;
  const rows = place.count / row - 1;
  skin.computeBoundingSphere();
  const middle = skin.boundingSphere?.center;
  // A mirrored sheet is wound the other way around, and its normals point inwards.
  let facing = 0;
  for (let at = 0; at < place.count; at++)
    facing +=
      normal.getX(at) * (place.getX(at) - (middle?.x ?? 0)) +
      normal.getY(at) * (place.getY(at) - (middle?.y ?? 0)) +
      normal.getZ(at) * (place.getZ(at) - (middle?.z ?? 0));
  const side = facing < 0 ? -1 : 1;
  const wear = new Float32Array(place.count * 4);
  const reach = 2;
  for (let at = 0; at < place.count; at++) {
    const [i, j] = [at % row, Math.floor(at / row)];
    let bend = 0;
    for (const [across, up] of [
      [-reach, 0],
      [reach, 0],
      [0, -reach],
      [0, reach],
    ] as const) {
      const [x, y] = [i + across, j + up];
      if (x < 0 || y < 0 || x > columns || y > rows) continue;
      const other = y * row + x;
      const [dx, dy, dz] = [
        place.getX(other) - place.getX(at),
        place.getY(other) - place.getY(at),
        place.getZ(other) - place.getZ(at),
      ];
      const far = Math.hypot(dx, dy, dz) || 1;
      bend += (side * (dx * normal.getX(at) + dy * normal.getY(at) + dz * normal.getZ(at))) / far;
    }
    wear.set(
      [
        Math.min(1, Math.max(0, bend * 0.9)),
        Math.min(1, Math.max(0, -bend * 0.55 - 0.12)),
        inlay(i / columns, j / rows),
        1,
      ],
      at * 4,
    );
  }
  skin.setAttribute('wear', new BufferAttribute(wear, 4));
}

/** Even in the middle, and close together at both ends. */
const spread = (share: number) => mix(share, 0.5 - Math.cos(share * Math.PI) / 2, 0.62);
