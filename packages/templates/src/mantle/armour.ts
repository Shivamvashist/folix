import {
  type BufferGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  SphereGeometry,
  TorusGeometry,
} from 'three';

import { createPlateSkin, createSkin, mix, type Point, step } from './skin';

/** The body under the armour, as half its width and depth at a height. */
function readBody(y: number): { wide: number; deep: number } {
  const down = step(-y, 1.5, 3.4);
  const neck = step(y, -1.62, -1.2);
  return {
    wide: mix(mix(1.2, 0.86, down), 0.5, neck),
    deep: mix(mix(0.72, 0.54, down), 0.48, neck),
  };
}

/** A place on the chest: `angle` from the middle, in radians, and a height. */
function onBody(angle: number, y: number, out: number): Point {
  const { wide, deep } = readBody(y);
  return [Math.sin(angle) * (wide + out), y, Math.cos(angle) * (deep + out) + 0.02];
}

/** Rings of the collar, one inside the other. */
const collar = (index: number): BufferGeometry =>
  createPlateSkin(
    90,
    14,
    (u, v, lift) => {
      const angle = (u - 0.5) * 2.7;
      const y = -1.02 - index * 0.15 - (1 - v) * 0.21 - Math.cos(angle) * 0.05;
      const { wide, deep } = { wide: 0.6 + index * 0.115, deep: 0.56 + index * 0.085 };
      const flare = v * 0.05;
      return [Math.sin(angle) * (wide + lift + flare), y, Math.cos(angle) * (deep + lift + flare) + 0.03];
    },
    { lift: 0.035, edge: 0.16 },
  );

/** Half of the breastplate. The two halves meet in a keel. */
const breast = (side: number): BufferGeometry =>
  createPlateSkin(
    70,
    70,
    (u, v, lift) => {
      const angle = side * mix(0.012, 1.18 - 0.22 * v, u);
      const low = mix(-2.62, -2.42, u);
      const top = -1.47 - 0.16 * Math.sin(u * Math.PI) - 0.1 * (1 - u);
      const y = mix(low, top, v);
      const muscle = 0.15 * Math.exp(-(((u - 0.42) / 0.36) ** 2)) * Math.exp(-(((v - 0.6) / 0.4) ** 2));
      return onBody(angle, y, lift + muscle);
    },
    { lift: 0.06, edge: 0.05, keel: (u) => 0.1 * Math.max(0, 1 - u / 0.2) },
  );

/** Bands over the belly that slide over each other. */
const band = (index: number): BufferGeometry =>
  createPlateSkin(
    80,
    12,
    (u, v, lift) => {
      const angle = (u - 0.5) * 2.1;
      const y = -2.55 - index * 0.2 + v * 0.27 - Math.cos(angle * 1.4) * 0.07;
      return onBody(angle, y, lift - index * 0.012 + 0.03 * Math.max(0, 1 - Math.abs(angle) / 0.12));
    },
    { lift: 0.045, edge: 0.18 },
  );

/** A place on one of the plates of a shoulder: `around` the arm, and `v` from its top edge down. */
function onShoulder(side: number, index: number, around: number, v: number, lift: number): Point {
  const over = mix(0.12 + index * 0.36, 0.62 + index * 0.36, v);
  const size = 0.84 + lift + 0.045 * (3 - index);
  return [
    side * (1.08 + Math.sin(over) * Math.cos(around) * size * 0.92),
    -2.0 + Math.cos(over) * size * 0.8,
    Math.sin(over) * Math.sin(around) * size * 0.98 + 0.1,
  ];
}

/** Plates over a shoulder, like the back of an armadillo. */
const shoulder = (side: number, index: number): BufferGeometry =>
  createPlateSkin(
    60,
    18,
    (u, v, lift) => {
      return onShoulder(side, index, (u - 0.5) * 2.7, v, lift);
    },
    { lift: 0.04, edge: 0.13 },
  );

/** The crest on the keel, a narrow blade. */
const crest = (): BufferGeometry =>
  createSkin(20, 50, (u, v) => {
    const y = mix(-2.5, -1.62, v);
    const wide = 0.052 * Math.sin(v * Math.PI) ** 0.6;
    const { deep } = readBody(y);
    return [
      (u - 0.5) * 2 * wide,
      y,
      deep + 0.2 + 0.055 * (1 - Math.abs(u - 0.5) * 2) * Math.sin(v * Math.PI) ** 0.5,
    ];
  });

export type Piece = {
  body: Group;
  /** Where it comes from before it locks, and how it is turned then. */
  from: Point;
  spin: number;
};

/** How many pieces an armour has: one for each role a portfolio can hold. */
export const PIECE_COUNT = 12;

type Metals = { iron: Material; dark: Material; gilt: Material };

function rivet(at: readonly Point[], metal: Material): InstancedMesh {
  const heads = new InstancedMesh(new SphereGeometry(0.026, 12, 8), metal, at.length);
  at.forEach(([x, y, z], index) => heads.setMatrixAt(index, new Matrix4().makeTranslation(x, y, z)));
  heads.castShadow = true;
  return heads;
}

/** Every piece of the armour, in the order it is put on. */
export function createArmour({ iron, dark, gilt }: Metals): Piece[] {
  const piece = (
    from: Point,
    spin: number,
    parts: readonly (BufferGeometry | InstancedMesh)[],
    metal = iron,
  ): Piece => {
    const body = new Group();
    for (const part of parts) {
      const mesh = part instanceof InstancedMesh ? part : new Mesh(part, metal);
      mesh.castShadow = mesh.receiveShadow = true;
      body.add(mesh);
    }
    return { body, from, spin };
  };
  const sides = [-1, 1] as const;
  const arc = (count: number, from: number, to: number, y: (angle: number) => number, out: number): Point[] =>
    Array.from({ length: count }, (_, index) => {
      const angle = mix(from, to, index / (count - 1));
      return onBody(angle, y(angle), out);
    });

  /** Each plate is held at its lower edge, by rivets of the same iron. */
  const studs = (side: number, index: number) =>
    rivet(
      [0.35, 0.65, 0.95, 1.22].map((around) => onShoulder(side, index, around, 0.8, 0.045)),
      iron,
    );
  const belt = (index: number) =>
    rivet(
      [-0.86, -0.56, 0.56, 0.86].map((angle) =>
        onBody(angle, -2.42 - index * 0.2 - Math.cos(angle * 1.4) * 0.07, 0.05 - index * 0.012),
      ),
      iron,
    );

  const [left, right] = sides.map((side) => ({
    breast: piece([side * 1.6, -0.3, 1.5], side * 0.9, [
      breast(side),
      rivet(
        arc(5, side * 0.32, side * 0.92, (angle) => -1.66 + Math.abs(angle) * 0.02, 0.11),
        gilt,
      ),
    ]),
    top: piece([side * 1.9, 1.1, 0.4], side * -1.1, [
      shoulder(side, 0),
      shoulder(side, 1),
      studs(side, 0),
      studs(side, 1),
    ]),
    low: piece([side * 2.1, -0.9, 0.5], side * 1.2, [
      shoulder(side, 2),
      shoulder(side, 3),
      studs(side, 2),
      studs(side, 3),
    ]),
  }));
  if (!left || !right) throw new Error('An armour has two sides');
  return [
    piece([0, 1.3, 1.1], 0.5, [collar(0)]),
    left.breast,
    right.breast,
    piece([0, -1.2, 1.4], -0.4, [band(0), band(1), belt(0), belt(1)]),
    left.top,
    right.top,
    piece([0, 1.1, 1.6], -0.5, [collar(1)]),
    piece([-0.8, -1.6, 1.2], 0.4, [band(2), belt(2)], dark),
    left.low,
    right.low,
    piece([0.8, -1.8, 1.2], -0.4, [band(3), belt(3)], dark),
    piece([0, 0.4, 2.1], 0, [crest()], gilt),
  ];
}

/** A clasp that holds the cloak: a long thorn with four flat sides, set across a smaller one. */
export function createClasp(side: number): BufferGeometry {
  const at: Point = [side * 0.8, -1.52, 0.76];
  const tilt = side * 0.62;
  return createSkin(64, 24, (u, v) => {
    const turn = u * Math.PI * 2;
    const [cos, sin] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    // Two diamonds, one tall and one wide. The outline is whichever reaches further.
    const reach = Math.max(1 / (cos / 0.105 + sin / 0.36), 1 / (cos / 0.22 + sin / 0.13));
    const [x, y] = [Math.cos(turn) * v * reach, Math.sin(turn) * v * reach];
    const z = 0.1 * (1 - v) + 0.035 * step(1 - v, 0, 0.12);
    return [
      at[0] + x * Math.cos(tilt) + z * Math.sin(tilt),
      at[1] + y,
      at[2] - x * Math.sin(tilt) + z * Math.cos(tilt),
    ];
  });
}

/** A chain that hangs from one clasp to the other. */
export function createChain(metal: Material): InstancedMesh {
  const COUNT = 25;
  const links = new InstancedMesh(new TorusGeometry(0.036, 0.0105, 8, 18), metal, COUNT);
  const place = new Matrix4();
  for (let index = 0; index < COUNT; index++) {
    const share = index / (COUNT - 1);
    const x = mix(-0.66, 0.66, share);
    const sag = 0.24 * (1 - (2 * share - 1) ** 2);
    const y = -1.55 - sag;
    place.makeRotationZ(Math.atan2(-0.24 * 4 * (1 - 2 * share), 1.32) + Math.PI / 2);
    if (index % 2 === 0) place.multiply(new Matrix4().makeRotationY(Math.PI / 2));
    place.scale({ x: 1, y: 1.35, z: 1 } as never);
    place.setPosition(x, y, 0.94 + 0.12 * (1 - (2 * share - 1) ** 2));
    links.setMatrixAt(index, place);
  }
  links.castShadow = true;
  return links;
}
