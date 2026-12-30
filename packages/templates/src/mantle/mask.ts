import { Group, Mesh, Vector3 } from 'three';

import { ease } from '../three/act';
import { createDice } from '../three/paint';
import { createMaskIron, type Iron } from './iron';
import type { House } from './palette';
import type { Shapes } from './shapes';
import type { Point } from './skin';
import type { Sparks } from './sparks';
import { type Plate, PLATES } from './visage';

type Way = {
  /** Where it comes from before the mask closes for the first time. */
  from: Point;
  turn: Point;
  /** When it sets out, in seconds. */
  start: number;
  /** Where it floats while the mask is held open, and after how long it lets go. */
  open: Point;
  tilt: Point;
  after: number;
};

const WAYS: Record<Plate, Way> = {
  brow: {
    from: [0, 1.5, 1.6],
    turn: [-0.9, 0, 0],
    start: 1.05,
    open: [0, 0.68, 0.5],
    tilt: [-0.2, 0, 0.03],
    after: 1.25,
  },
  left: {
    from: [-1.9, -0.2, 1.3],
    turn: [0, -1.3, 0.3],
    start: 0.6,
    open: [-0.92, -0.04, 0.3],
    tilt: [0.05, 0.5, 0.12],
    after: 0.95,
  },
  right: {
    from: [1.9, -0.2, 1.3],
    turn: [0, 1.3, -0.3],
    start: 0.78,
    open: [0.92, 0.02, 0.34],
    tilt: [-0.04, -0.5, -0.1],
    after: 0.75,
  },
  mouth: {
    from: [0, -1.5, 1.7],
    turn: [1, 0, 0],
    start: 1.4,
    open: [0.03, -0.52, 0.55],
    tilt: [0.18, 0.05, -0.05],
    after: 0.5,
  },
};
const FLIGHT = 1.05;
/** The eyes light once everything is closed. */
export const LIT_AT = 2.75;

type Held = {
  way: Way;
  mesh: Mesh;
  /** Places along its outline, where the sparks come from. */
  rim: Vector3[];
  /** How far it is off the face, and how fast it moves: 0 is locked, 1 floats in front of it. */
  off: number;
  speed: number;
  isLocked: boolean;
};

export type Grip = {
  /** A pointer is on the figure. */
  isNear: boolean;
  /** A pointer holds the mask. */
  isHeld: boolean;
};

/**
 * Four plates that lock over a face. They fly in one by one, stop just off it, and slam shut. Held for
 * a while, they tremble, let go one after the other and float; let go, they slam shut again.
 */
export class Mask {
  readonly body = new Group();
  readonly iron: Iron;
  private readonly seam = { value: 0 };
  private readonly plates: Held[];
  private readonly dice = createDice(53);
  private age = 0;
  private hold = 0;
  private near = 0;
  private due = 0;

  constructor(
    house: House,
    shapes: Shapes['plates'],
    private readonly sparks: Sparks,
    /** A plate has locked: which side it hit the head from, and how hard. */
    private readonly onLock: (from: Point, strength: number) => void,
  ) {
    this.iron = createMaskIron(house, this.seam);
    this.plates = PLATES.map((plate) => {
      const geometry = shapes[plate];
      const mesh = new Mesh(geometry, this.iron);
      mesh.castShadow = mesh.receiveShadow = true;
      this.body.add(mesh);
      const [place, wear] = [geometry.getAttribute('position'), geometry.getAttribute('wear')];
      const rim: Vector3[] = [];
      for (let index = 0; index < place.count; index += 23)
        if (wear.getW(index) === 0)
          rim.push(new Vector3(place.getX(index), place.getY(index), place.getZ(index)));
      return { way: WAYS[plate], mesh, rim, off: 0, speed: 0, isLocked: false };
    });
  }

  /** How much of the mask is off, 0 to 1. */
  get bare(): number {
    return this.plates.reduce((sum, { off }) => sum + Math.min(1, Math.max(0, off)), 0) / this.plates.length;
  }

  /** How long somebody has held it, 0 to 1: it strains before anything lets go. */
  get strain(): number {
    return Math.min(1, this.hold / 0.5);
  }

  /** `glow` is how much light there is behind it. True while it moves. */
  step(seconds: number, time: number, glow: number, { isNear, isHeld }: Grip, isPlain: boolean): boolean {
    this.age = isPlain ? 99 : this.age + seconds;
    const canOpen = this.age > LIT_AT && !isPlain;
    this.hold = isHeld && canOpen ? this.hold + seconds : 0;
    const near = isNear && canOpen ? 1 : 0;
    this.near = isPlain ? 0 : this.near + (near - this.near) * (1 - Math.exp(-seconds * 6));
    let isMoving = this.hold > 0 || Math.abs(near - this.near) > 0.004;

    for (const plate of this.plates) {
      const { way, mesh } = plate;
      const flown = isPlain ? 1 : (this.age - way.start) / FLIGHT;
      const far = toFar(flown);
      if (flown < 1) isMoving = true;
      else if (this.pull(plate, seconds)) isMoving = true;
      if (flown >= 1 && !plate.isLocked) {
        plate.isLocked = true;
        if (!isPlain) this.lock(plate, 1);
      }
      const off = Math.max(-0.02, plate.off);
      // Straight off the face first, then to the side.
      const [out, aside] = [ease(off, 0, 0.45), ease(off, 0.15, 1)];
      const float = Math.max(0, off) * 0.035;
      const shake = this.strain * (1 - Math.min(1, off * 3)) * 0.0045;
      const wobble = (step: number) => Math.sin(time * (0.9 + step * 0.23) + way.after * 7 + step) * float;
      const jitter = () => (this.dice() - 0.5) * 2 * shake;
      const crack = this.near * 0.014 + this.strain * 0.02;
      const spread = Math.hypot(...way.open);
      const put = (axis: 0 | 1 | 2) =>
        way.from[axis] * far +
        way.open[axis] * (axis === 2 ? out : aside) +
        (way.open[axis] / spread) * crack +
        wobble(axis) +
        jitter();
      mesh.visible = flown > 0;
      mesh.position.set(put(0), put(1), put(2) + Math.min(0, plate.off) * 0.6);
      const turn = (axis: 0 | 1 | 2) =>
        way.turn[axis] * far + way.tilt[axis] * aside + wobble(axis + 3) * 1.6 + jitter() * 1.5;
      mesh.rotation.set(turn(0), turn(1), turn(2));
    }
    this.seam.value = glow * (1 + this.near * 1.6) + this.strain * 0.5 - this.bare * 0.25;
    this.scatter(seconds);
    return isMoving;
  }

  /** Lets a plate go once it has been held long enough, and draws it back when nobody holds it. */
  private pull(plate: Held, seconds: number): boolean {
    const isOpen = this.hold > plate.way.after;
    const target = isOpen ? 1 : 0;
    if (!isOpen && plate.off === 0 && plate.speed === 0) return false;
    if (isOpen && plate.off === 0) {
      // It breaks loose, and is thrown a little further than it will float.
      plate.speed = 3.4;
      this.crackle(plate, 26, 1);
    }
    const [stiffness, damping] = isOpen ? [24, 6] : [150, 7];
    const steps = Math.max(1, Math.ceil(seconds / 0.008));
    for (let index = 0; index < steps; index++) {
      const before = plate.off;
      plate.speed += ((target - plate.off) * stiffness - plate.speed * damping) * (seconds / steps);
      plate.off += plate.speed * (seconds / steps);
      if (!isOpen && before > 0 && plate.off <= 0) {
        const strength = Math.min(1, -plate.speed / 7);
        plate.off = plate.speed = 0;
        this.lock(plate, 0.45 + strength);
        return true;
      }
    }
    return true;
  }

  private lock(plate: Held, strength: number): void {
    this.crackle(plate, Math.round(30 * strength), 1.1 * strength);
    this.onLock(plate.way.open, strength);
  }

  /** Sparks from all along the outline of a plate. */
  private crackle(plate: Held, count: number, pace: number): void {
    for (let index = 0; index < count; index++) {
      const from = this.pickRim(plate);
      if (from)
        this.sparks.throw(from, { count: 1, pace, way: [from[0] * pace, (from[1] - 0.05) * pace, 0.5] });
    }
  }

  /** While it is held open, light runs off every edge, and rises around the whole head. */
  private scatter(seconds: number): void {
    const { bare } = this;
    const wanted = this.hold > 0 ? this.strain * 40 + bare * 210 : bare * 90;
    this.due += wanted * seconds;
    while (this.due >= 1) {
      this.due -= 1;
      if (this.dice() < 0.62) {
        const from = this.pickRim(this.plates[Math.floor(this.dice() * this.plates.length)]);
        if (from)
          this.sparks.throw(from, {
            count: 1,
            pace: 0.55 + bare * 0.4,
            way: [from[0] * 1.1, from[1] * 0.9, 0.5],
          });
      } else {
        const angle = this.dice() * Math.PI * 2;
        const far = 0.85 + this.dice() * 0.65;
        this.sparks.throw(
          [Math.cos(angle) * far, Math.sin(angle) * far * 1.15 - 0.1, 0.2 + this.dice() * 0.9],
          {
            count: 1,
            pace: 0.35,
            life: 2.1,
            isEmber: true,
          },
        );
      }
    }
  }

  private pickRim(plate: Held | undefined): Point | null {
    const place = plate?.rim[Math.floor(this.dice() * plate.rim.length)];
    if (!plate || !place) return null;
    plate.mesh.updateMatrix();
    this.body.updateMatrix();
    const { x, y, z } = place.clone().applyMatrix4(plate.mesh.matrix).applyMatrix4(this.body.matrix);
    return [x, y, z];
  }
}

/** The way in: fast at first, a breath just off the face, drawn back a little, and then the slam. */
function toFar(share: number): number {
  if (share >= 1) return 0;
  const t = Math.max(0, share);
  if (t < 0.6) return 0.12 + 0.88 * (1 - t / 0.6) ** 2.6;
  if (t < 0.84) return 0.12 + 0.03 * ease(t, 0.6, 0.84);
  return 0.15 * (1 - ((t - 0.84) / 0.16) ** 2);
}
