import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  Path,
  Shape,
  SphereGeometry,
} from 'three';

import { createDice } from '../three/paint';
import type { House } from './palette';

const FULL = Math.PI * 2;
/** Rays run from the core to the rim, as shares of the radius of the seal. */
const [CORE, RIM] = [0.34, 0.84];

const extrude = (shape: Shape, depth: number, bevel: number): BufferGeometry =>
  new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 64,
  }).translate(0, 0, -depth / 2);

function ring(outer: number, inner: number, depth: number, bevel = 0.012): BufferGeometry {
  const shape = new Shape().absarc(0, 0, outer - bevel, 0, FULL, false);
  shape.holes.push(new Path().absarc(0, 0, inner + bevel, 0, FULL, true));
  return extrude(shape, depth, bevel);
}

/** A star or a plain figure with straight sides. */
function figure(points: number, outer: number, inner: number, turn = 0): Shape {
  const shape = new Shape();
  const count = inner === outer ? points : points * 2;
  for (let index = 0; index < count; index++) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = turn + (index / count) * FULL + Math.PI / 2;
    const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/** One ray: a blade that points outwards, at 12 o'clock. */
function blade(kind: number, wide: number): Shape {
  const shape = new Shape();
  const waist = kind === 0 ? 0.7 : kind === 1 ? 0.36 : 0.52;
  const middle = CORE + (RIM - CORE) * waist;
  shape.moveTo(0, CORE + 0.015);
  shape.lineTo(wide, middle);
  if (kind === 1) shape.quadraticCurveTo(wide * 0.3, middle + 0.12, 0, RIM - 0.01);
  else shape.lineTo(0, RIM - 0.01);
  if (kind === 1) shape.quadraticCurveTo(-wide * 0.3, middle + 0.12, -wide, middle);
  else shape.lineTo(-wide, middle);
  shape.closePath();
  return shape;
}

export type SealFacts = {
  /** Always the same for the same project. */
  seed: number;
  rays: number;
  rivets: number;
};

type Metals = { iron: Material; dark: Material; gilt: Material };

/** The seal of one project, forged from its facts: a ray for every result and a rivet for every tool. */
export class Seal {
  readonly body = new Group();
  private readonly rays: MeshStandardMaterial[];
  private readonly sparks: Mesh<BufferGeometry, MeshBasicMaterial>[];
  private readonly heart: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly glow: number[];
  private readonly light: Color;

  constructor({ seed, rays, rivets }: SealFacts, { iron, dark, gilt }: Metals, house: House) {
    const dice = createDice(Math.round(seed * 97) + 13);
    this.light = new Color(house.light);
    const add = (geometry: BufferGeometry, metal: Material, z = 0) => {
      const mesh = new Mesh(geometry, metal);
      mesh.position.z = z;
      mesh.castShadow = mesh.receiveShadow = true;
      this.body.add(mesh);
      return mesh;
    };
    add(ring(1, 0.88, 0.13, 0.022), iron);
    add(ring(0.875, 0.845, 0.09, 0.006), gilt);
    add(new CylinderGeometry(0.85, 0.85, 0.03, 96).rotateX(Math.PI / 2), dark, -0.02);
    // Lines cut into the plate behind the rays.
    const lines = 2 + Math.floor(dice() * 3);
    for (let index = 0; index < lines; index++) {
      const radius = 0.44 + (index / lines) * 0.38;
      for (const side of [-1, 1])
        add(ring(radius + 0.008, radius - 0.004, 0.012, 0.002), iron, side * 0.02 - 0.02);
    }

    const sides = [3, 4, 5, 6, 8][Math.floor(dice() * 5)] ?? 4;
    const sharp = 0.45 + dice() * 0.3;
    add(ring(CORE, CORE - 0.045, 0.15, 0.01), iron);
    add(extrude(figure(sides, 0.27, 0.27 * sharp), 0.12, 0.014), gilt);
    this.heart = new Mesh(
      new OctahedronGeometry(0.085, 0),
      new MeshBasicMaterial({ color: this.light.clone().multiplyScalar(1.6) }),
    );
    this.heart.scale.z = 1.35;
    this.body.add(this.heart);

    const count = Math.max(0, rays);
    const kind = Math.floor(dice() * 3);
    const wide = Math.min(0.12, 0.62 / Math.max(3, count));
    const shape = extrude(blade(kind, wide), 0.07, 0.014);
    const line = new CylinderGeometry(0.008, 0.008, RIM - CORE - 0.06, 6).translate(0, (RIM + CORE) / 2, 0);
    this.glow = Array.from({ length: count }, () => 0);
    this.sparks = [];
    this.rays = this.glow.map((_, index) => {
      const metal = new MeshStandardMaterial({ color: house.iron, metalness: 1, roughness: 0.3 });
      metal.emissive.copy(this.light);
      metal.emissiveIntensity = 0;
      const ray = add(shape, metal);
      ray.rotation.z = -(index / count) * FULL;
      const spark = new Mesh(
        line,
        new MeshBasicMaterial({
          color: this.light,
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      spark.rotation.z = ray.rotation.z;
      spark.position.z = 0.062;
      this.sparks.push(spark);
      this.body.add(spark);
      return metal;
    });

    if (rivets > 0) {
      const heads = new InstancedMesh(new SphereGeometry(0.03, 14, 10), gilt, rivets * 2);
      for (let index = 0; index < rivets; index++) {
        const angle = Math.PI / 2 - ((index + 0.5) / rivets) * FULL;
        for (const side of [0, 1]) {
          heads.setMatrixAt(
            index * 2 + side,
            new Matrix4().makeTranslation(
              Math.cos(angle) * 0.94,
              Math.sin(angle) * 0.94,
              side ? 0.085 : -0.085,
            ),
          );
        }
      }
      this.body.add(heads);
    }
  }

  /** Lights the ray that is asked for. True while one is still fading. */
  step(seconds: number, time: number, lit: number, isPlain: boolean): boolean {
    let isMoving = false;
    this.glow.forEach((value, index) => {
      const target = index === lit ? 1 : 0;
      const next = isPlain ? target : value + (target - value) * (1 - Math.exp(-seconds * 9));
      const settled = Math.abs(target - next) < 0.004 ? target : next;
      if (settled !== target) isMoving = true;
      this.glow[index] = settled;
      const ray = this.rays[index];
      const spark = this.sparks[index];
      if (ray) ray.emissiveIntensity = settled * 0.55;
      if (spark) spark.material.opacity = settled * (isPlain ? 0.9 : 0.75 + Math.sin(time * 31) * 0.25);
    });
    const beat = isPlain ? 0 : Math.sin(time * 1.7) * 0.25;
    this.heart.material.color.copy(this.light).multiplyScalar(1.5 + beat + (lit >= 0 ? 1.6 : 0));
    return isMoving;
  }

  /** The ray at a place on the seal, or -1. */
  find(x: number, y: number): number {
    const away = Math.hypot(x, y);
    const count = this.glow.length;
    if (count === 0 || away < CORE || away > 0.9) return -1;
    const turn = (Math.PI / 2 - Math.atan2(y, x) + FULL * 2) % FULL;
    return Math.round((turn / FULL) * count) % count;
  }
}
