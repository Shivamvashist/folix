import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
} from 'three';

import { createDice, paint } from '../three/paint';
import type { Point } from './skin';

/** The most that fly at the same time. Older ones make room for new ones. */
const MOST = 520;
const FALL = 3.1;

type Spark = { at: Point; way: Point; life: number; size: number; isEmber: boolean };

/** How a handful of sparks leaves a place. */
export type Throw = {
  count: number;
  /** Which way they go, on top of a random one. */
  way?: Point;
  pace?: number;
  life?: number;
  /** Embers drift upwards instead of falling. */
  isEmber?: boolean;
};

/** Sparks as short streaks of light: each is as long as it is fast, and cools from white to its colour. */
export class Sparks {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly flying: Spark[] = [];
  private readonly dice = createDice(97);
  private readonly hot: Color;
  private readonly cool: Color;

  constructor(light: string) {
    this.cool = new Color(light);
    this.hot = this.cool.clone().lerp(new Color('#fff'), 0.55);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(MOST * 12), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(MOST * 12), 3));
    const uv = new Float32Array(MOST * 8);
    const faces: number[] = [];
    for (let index = 0; index < MOST; index++) {
      uv.set([0, 0, 0, 1, 1, 1, 1, 0], index * 8);
      const a = index * 4;
      faces.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));
    geometry.setIndex(faces);
    geometry.setDrawRange(0, 0);
    this.mesh = new Mesh(
      geometry,
      new MeshBasicMaterial({
        map: paint(64, 32, (pen) => {
          pen.fillStyle = '#000';
          pen.fillRect(0, 0, 64, 32);
          pen.setTransform(1, 0, 0, 0.5, 0, 0);
          const light = pen.createRadialGradient(44, 32, 0, 36, 32, 28);
          light.addColorStop(0, '#fff');
          light.addColorStop(0.35, '#999');
          light.addColorStop(1, '#000');
          pen.fillStyle = light;
          pen.fillRect(0, 0, 64, 64);
        }),
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        fog: false,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  /** True while any of them flies. */
  get isBusy(): boolean {
    return this.flying.length > 0;
  }

  throw(from: Point, { count, way = [0, 0, 0], pace = 1, life = 1, isEmber = false }: Throw): void {
    const { dice } = this;
    for (let index = 0; index < count; index++) {
      const angle = dice() * Math.PI * 2;
      const fast = (0.35 + dice() ** 2 * 2.4) * pace;
      this.flying.push({
        at: [...from],
        way: [
          way[0] + Math.cos(angle) * fast,
          way[1] + Math.sin(angle) * fast + (isEmber ? 0.2 : 0.5) * pace,
          way[2] + (dice() * 1.5 - 0.25) * pace,
        ],
        life: (0.35 + dice() * 0.75) * life,
        size: 0.008 + dice() ** 3 * 0.016,
        isEmber,
      });
    }
    this.flying.splice(0, Math.max(0, this.flying.length - MOST));
  }

  step(seconds: number): void {
    const { geometry } = this.mesh;
    const place = geometry.getAttribute('position') as BufferAttribute;
    const color = geometry.getAttribute('color') as BufferAttribute;
    const tone = new Color();
    let count = 0;
    for (const spark of this.flying) {
      const { at, way, isEmber } = spark;
      spark.life -= seconds;
      if (spark.life <= 0) continue;
      const slow = Math.exp(-seconds * (isEmber ? 1.6 : 1.1));
      way[0] = way[0] * slow + (isEmber ? Math.sin(at[1] * 5 + spark.size * 900) * seconds * 1.4 : 0);
      way[1] = way[1] * slow + (isEmber ? 0.7 : -FALL) * seconds;
      way[2] *= slow;
      for (const axis of [0, 1, 2] as const) at[axis] += way[axis] * seconds;
      // The camera looks along z, so a streak lies flat in front of it.
      const speed = Math.hypot(way[0], way[1]) || 1;
      const [dx, dy] = [way[0] / speed, way[1] / speed];
      const half = spark.size * Math.min(1, spark.life * 5);
      const tail = half * 2 + speed * 0.034;
      const [x, y, z] = at;
      const first = count * 4;
      place.setXYZ(first, x - dx * tail - dy * half, y - dy * tail + dx * half, z);
      place.setXYZ(first + 1, x - dx * tail + dy * half, y - dy * tail - dx * half, z);
      place.setXYZ(first + 2, x + dx * half + dy * half, y + dy * half - dx * half, z);
      place.setXYZ(first + 3, x + dx * half - dy * half, y + dy * half + dx * half, z);
      tone.copy(this.cool).lerp(this.hot, Math.min(1, spark.life * 1.6));
      tone.multiplyScalar(Math.min(1, spark.life * 3) * 5);
      for (let corner = 0; corner < 4; corner++) color.setXYZ(first + corner, tone.r, tone.g, tone.b);
      count += 1;
    }
    for (let index = this.flying.length - 1; index >= 0; index--)
      if ((this.flying[index]?.life ?? 0) <= 0) this.flying.splice(index, 1);
    geometry.setDrawRange(0, count * 6);
    place.needsUpdate = color.needsUpdate = true;
  }
}
