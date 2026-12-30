import { BoxGeometry, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';

import { Act, castShadows, ease, Spring, type View } from '../three/act';
import type { Clay } from './clay';
import { createBucket, createWheel, paintWood, type Wheel } from './furniture';
import type { Studio } from './glazes';
import { createLiquid, type Liquid } from './liquid';
import { createPiece, LivePot } from './pots';
import { getForm, radiusAt, THROWN } from './shape';
import { createGround, lightRoom } from './studio';

/** The table, the glaze in the bucket and the board, as heights. The top of the wheel is 0. */
const TABLE = -0.42;
const GLAZE = 1.02;
const BOARD = -0.29;
/** Where the bucket and the board stand, to the right of the wheel. */
const BUCKET_AT = 4.6;
const BOARD_AT = 9.1;
/** The clay below this share of the height stays bare: that is where a potter holds it. */
const HELD = 0.14;
/** Half of what has to fit in the picture, sideways. */
const HALF_WIDE = 1.86;
/** How long each step at the wheel takes, in seconds: centring, opening, pulling up, closing in. */
const PACE = [1, 0.95, 1.5, 1.9] as const;
const DROPS = 6;

/** At the wheel, into the glaze and onto the board: the first half of the life of a pot. */
export class Making extends Act {
  private readonly pot: LivePot;
  private readonly wheel: Wheel;
  private readonly liquid: Liquid;
  private readonly drops: Mesh[];
  private readonly sun;
  private readonly tilt = new Mesh();
  private thrown = 0;
  private shown: number | null = null;
  private angle = 0;
  private time = 0;
  private isHeld = false;
  /** Where the pointer rests against the clay, and how much the clay gives there. */
  private brushed = { at: 0.5, isOn: false };
  private readonly give = new Spring(0, 90, 13);
  private isTurned = false;

  constructor(
    private readonly clay: Clay,
    studio: Studio,
    /** The clay is ready to be shaped, or not yet. */
    private readonly onReady: (isReady: boolean) => void,
  ) {
    super();
    this.sun = lightRoom(this.scene, 3.1);
    const ground = createGround(0.17);
    ground.position.y = TABLE;
    this.pot = new LivePot(studio);
    this.tilt.add(this.pot.body);
    this.wheel = createWheel(studio, TABLE);
    const bucket = createBucket(studio, TABLE, GLAZE);
    this.liquid = createLiquid(studio.glazes[0]);
    this.liquid.surface.position.set(BUCKET_AT, GLAZE, 0);
    bucket.position.x = BUCKET_AT;
    const drop = new SphereGeometry(0.022, 12, 10);
    this.drops = Array.from({ length: DROPS }, () => new Mesh(drop, this.liquid.material));
    this.scene.add(ground, this.tilt, this.wheel.stand, bucket, this.liquid.surface, ...this.drops);
    this.scene.add(createBoard(studio));
  }

  step(seconds: number, view: View): boolean {
    const isPlain = view.isCalm || view.isStill;
    const isMoving = this.follow(seconds, view, isPlain);
    const shown = this.shown ?? 0;
    this.time += seconds;

    const before = this.thrown;
    if (isPlain || shown > 0.03) this.thrown = THROWN;
    else if (this.thrown < THROWN) this.thrown += seconds / (PACE[Math.floor(this.thrown)] ?? 1);
    this.thrown = Math.min(THROWN, this.thrown);
    if (this.thrown === THROWN && before < THROWN) this.onReady(true);
    const isThrowing = this.thrown < THROWN;

    // The wheel runs fast under a hand, and stops once the pot leaves it.
    const pace = isPlain ? 0 : (isThrowing || this.isHeld ? 6.5 : 2.1) * (1 - ease(shown, 0, 0.09));
    this.angle += pace * seconds;
    this.wheel.head.rotation.y = -this.angle;
    this.pot.body.rotation.y = -this.angle;
    const wobble = isPlain
      ? 0
      : 0.012 * Math.max(0, 1 - Math.abs(this.thrown - 0.6)) + (this.isHeld ? 0.004 : 0);
    this.pot.body.rotation.x = Math.sin(this.angle * 1.02) * wobble;

    const isGiving = this.give.step(seconds, this.brushed.isOn && !this.isHeld && !isPlain ? -0.05 : 0);
    if (!this.isTurned || before !== this.thrown || isGiving || this.isHeld) {
      this.pot.turn(this.thrown, this.clay.touch, { at: this.brushed.at, by: this.give.value });
      this.isTurned = true;
    }
    this.carry(shown);
    if (view.isStill) this.pot.material.uniforms.uRaw.value = 0;
    this.drip(shown, isPlain);
    this.aim(shown);
    this.liquid.step(this.time);
    return (
      !isPlain &&
      (isMoving || isThrowing || isGiving || this.isHeld || shown < 0.09 || (shown > 0.4 && shown < 0.8))
    );
  }

  /** The page scrolls in jumps. The scene goes after it at its own pace. */
  private follow(seconds: number, { progress, isStill }: View, isPlain: boolean): boolean {
    if (isPlain) {
      // A small preview shows the pot in its colour, which says more than clay.
      this.shown = isStill || progress > 0.4 ? 1 : 0;
      return false;
    }
    this.shown ??= progress;
    const away = progress - this.shown;
    this.shown += away * (1 - Math.exp(-seconds * 5.5));
    if (Math.abs(away) > 0.0004) return true;
    this.shown = progress;
    return false;
  }

  /** Takes the pot off the wheel, turns it over into the glaze and sets it down on the board. */
  private carry(shown: number) {
    const { height } = this.pot.curve;
    const over = GLAZE + height / 2 + 0.34;
    const under = GLAZE - height * (0.5 - HELD);
    const mix = (from: number, to: number, share: number) => from + (to - from) * share;
    let y = mix(height / 2, over, ease(shown, 0.05, 0.3));
    y = mix(y, under, ease(shown, 0.42, 0.55));
    y = mix(y, over, ease(shown, 0.6, 0.72));
    y = mix(y, BOARD + height / 2, ease(shown, 0.84, 1));
    const x = BUCKET_AT * ease(shown, 0.12, 0.38) + (BOARD_AT - BUCKET_AT) * ease(shown, 0.74, 0.94);
    this.tilt.position.set(x, y, 0);
    this.tilt.rotation.z = -Math.PI * (ease(shown, 0.18, 0.4) + ease(shown, 0.76, 0.93));
    this.pot.body.position.y = -height / 2;

    const { uniforms } = this.pot.material;
    uniforms.uWet.value = 1 - ease(shown, 0.03, 0.26);
    const deep = 0.5 - (GLAZE - y) / height;
    uniforms.uLine.value =
      shown < 0.4 ? 2 : shown < 0.55 ? Math.max(HELD, deep) + (deep > 0.995 ? 1 : 0) : HELD;
    uniforms.uRun.value = ease(shown, 0.6, 0.98);
    uniforms.uRaw.value = 0.18 + 0.82 * ease(shown, 0.66, 0.96);
    // Rings on the glaze while something goes through it.
    this.liquid.stir(Math.max(0, 1 - Math.abs(shown - 0.55) / 0.16));
  }

  /** What is too much runs off the lip and falls back into the bucket. */
  private drip(shown: number, isPlain: boolean) {
    const { height } = this.pot.curve;
    const lip = this.tilt.position.y - height / 2;
    const radius = radiusAt(this.pot.curve, 1) - 0.02;
    const room = lip - GLAZE;
    this.drops.forEach((drop, index) => {
      const fall = (this.time * 1.15 + index * 0.37) % 1;
      const angle = index * 2.4 + 0.6;
      drop.visible =
        !isPlain && shown > 0.62 && shown < 0.755 && room > 0.05 && index / DROPS < (0.77 - shown) * 9;
      drop.position.set(
        this.tilt.position.x + Math.cos(angle) * radius,
        lip - room * fall * fall,
        Math.sin(angle) * radius,
      );
      drop.scale.set(1, 1 + fall * 0.9, 1);
    });
  }

  private aim(shown: number) {
    const x = this.tilt.position.x;
    const high = ease(shown, 0.1, 0.36) - ease(shown, 0.8, 1);
    const far = Math.max(7.1, HALF_WIDE / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect));
    const middle = 0.62 + high * 0.72 - ease(shown, 0.8, 1) * 0.12;
    this.camera.position.set(x, middle + 1.45 + high * 0.2, far * (1 + high * 0.24));
    this.camera.lookAt(x, middle, 0);
    this.sun.position.set(x - 3.4, 5.4, 3.6);
    this.sun.target.position.set(x, 0, 0);
  }

  /** Where a point of the picture, -1 to 1 both ways, meets the clay. */
  private find(x: number, y: number): { at: number; radius: number; side: number } | null {
    const ray = new Vector3(x, y, 0.5).unproject(this.camera).sub(this.camera.position);
    const along = -this.camera.position.z / ray.z;
    const [across, up] = [this.camera.position.x + ray.x * along, this.camera.position.y + ray.y * along];
    const at = up / this.pot.curve.height;
    if (at < -0.04 || at > 1.1) return null;
    return { at: Math.min(1, Math.max(0, at)), radius: Math.abs(across), side: Math.sign(across) || 1 };
  }

  /** Where the right side of the clay is in the picture, for a hand that comes to it. */
  getSide(at: number): { x: number; y: number } {
    const { curve } = this.pot;
    const { x, y } = new Vector3(radiusAt(curve, at), at * curve.height, 0).project(this.camera);
    return { x, y };
  }

  private get isOnWheel(): boolean {
    return this.thrown === THROWN && (this.shown ?? 0) < 0.03;
  }

  /** The pointer comes by. Says on which side of the clay, where it can be taken hold of. */
  brush(x: number, y: number): 'left' | 'right' | null {
    const spot = this.isOnWheel ? this.find(x, y) : null;
    this.brushed.isOn = spot !== null && spot.radius < radiusAt(this.pot.curve, spot.at) + 0.12;
    if (spot && this.brushed.isOn) this.brushed.at += (spot.at - this.brushed.at) * 0.6;
    return spot && this.brushed.isOn ? (spot.side < 0 ? 'left' : 'right') : null;
  }

  /** A hand on the clay moves by a share of the picture. In is in, out is out, up makes it taller. */
  hold(x: number, y: number, byX: number, byY: number): void {
    const spot = this.find(x, y);
    if (!this.isOnWheel || !spot) return;
    this.isHeld = true;
    const wide = this.camera.position.z * Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect;
    this.clay.press(spot.at, (byX * wide * spot.side * 1.15) / radiusAt(this.pot.curve, spot.at), byY * 0.16);
  }

  release(): void {
    this.isHeld = false;
    this.brushed.isOn = false;
  }

  startAgain(): void {
    this.clay.startAgain();
    this.thrown = 0;
    this.onReady(false);
  }
}

/** A board with two pots that have been in the first fire already, and room for one more. */
function createBoard(studio: Studio): Mesh {
  const wood = new MeshStandardMaterial({ map: paintWood(), roughness: 0.78 });
  const board = new Mesh(new BoxGeometry(4.6, 0.09, 1.5), wood);
  board.position.set(BOARD_AT + 0.1, BOARD - 0.045, -0.05);
  for (const side of [-1, 1]) {
    const leg = new Mesh(new BoxGeometry(0.12, 0.06, 1.3), wood);
    leg.position.set(side * 1.7, -0.06, 0);
    board.add(leg);
  }
  for (const [index, x, z, size] of [
    [0, -1.42, -0.3, 0.68],
    [3, 1.5, -0.22, 0.56],
  ] as const) {
    const { body, material } = createPiece(getForm(index), 0, studio.glazes[2], studio, index + 20);
    material.uniforms.uLine.value = 2;
    body.scale.setScalar(size);
    body.position.set(x, 0.045, z);
    board.add(body);
  }
  castShadows(board);
  return board;
}
