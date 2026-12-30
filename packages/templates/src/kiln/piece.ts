import { Raycaster, Vector2 } from 'three';

import { Act, Spring, type View } from '../three/act';
import type { Glaze, Studio } from './glazes';
import { createPiece, type Pot } from './pots';
import { getForm, getRings } from './shape';
import { Roll } from './roll';
import { createGround, lightRoom } from './studio';

/** How close to a ring a pointer has to be, as a share of the height. */
const NEAR = 0.04;
/** A slow turn, in radians a second, so every side is seen once in a while. */
const TURN = 0.26;
/** How far a pot turns while the page scrolls past it, in radians. */
const ROLLED = 6.5;
const HALF_WIDE = 1.42;

type PieceOptions = { index: number; ringCount: number; glaze: Glaze; studio: Studio; seed: number };

/** One project as one finished pot. It can be turned by hand, and every ring on it is a result. */
export class Piece extends Act {
  private readonly pot: Pot;
  /** How tall the wall is, and how tall the whole piece with its lid. */
  private readonly wall: number;
  private readonly tall: number;
  private readonly rings: readonly number[];
  private readonly rocking = new Spring(0, 210, 7);
  private readonly roll = new Roll();
  private spin = TURN;
  private isHeld = false;
  /** The ring that is lit, or -1. */
  lit = -1;

  constructor({ index, ringCount, glaze, studio, seed }: PieceOptions) {
    super();
    lightRoom(this.scene, 2.5);
    const form = getForm(index);
    this.wall = form.curve.height;
    this.tall = this.wall * (form.hasLid ? 1.26 : 1);
    this.rings = getRings(form.rings, ringCount);
    this.pot = createPiece(form, ringCount, glaze, studio, seed);
    this.pot.body.rotation.y = 0.45;
    this.scene.add(this.pot.body, createGround(0.2));
  }

  step(seconds: number, view: View): boolean {
    const isPlain = view.isCalm || view.isStill;
    const gold = this.pot.material.uniforms.uGold.value;
    let isMoving = this.isHeld;
    gold.forEach((value, index) => {
      const target = index === this.lit ? 1 : 0;
      const next = isPlain ? target : value + (target - value) * (1 - Math.exp(-seconds * 9));
      gold[index] = Math.abs(target - next) < 0.004 ? target : next;
      if (gold[index] !== target) isMoving = true;
    });
    if (this.rocking.step(seconds, 0)) isMoving = true;
    this.pot.body.rotation.z = this.rocking.value;
    // Scrolling turns it as well: the same way a hand would, and a hand comes first.
    const rolled = this.roll.step(seconds, view.progress, isPlain);
    if (!this.isHeld) this.pot.body.rotation.y += rolled * ROLLED;
    if (!isPlain) {
      this.spin += (TURN - this.spin) * (1 - Math.exp(-seconds * 1.7));
      if (!this.isHeld) this.pot.body.rotation.y += this.spin * seconds;
    }
    this.frame();
    return !isPlain || isMoving;
  }

  private frame() {
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const far = Math.max(5.1, HALF_WIDE / (half * this.camera.aspect));
    const aim = this.tall / 2 + 0.04;
    this.camera.position.set(0, aim + 1.1, far);
    this.camera.lookAt(0, aim, 0);
  }

  hold(byX: number): void {
    this.isHeld = true;
    this.pot.body.rotation.y += byX * 3.2;
    this.spin = Math.max(-9, Math.min(9, byX * 3.2 * 60 * 0.5 + this.spin * 0.5));
  }

  /** Sets it turning, as a hand would that has let go. */
  push(side: number): void {
    this.spin = side * 3.4;
  }

  release(): void {
    this.isHeld = false;
  }

  /** A knock on the wall: it rocks on its foot and settles. */
  knock(side: number): void {
    this.rocking.speed -= side * 0.85;
  }

  /** The ring under the pointer, -1 when it is on the wall between two, and null beside the pot. */
  find(x: number, y: number): number | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x, y), this.camera);
    const [hit] = ray.intersectObject(this.pot.body.children[0] ?? this.pot.body, false);
    if (!hit) return null;
    const at = this.pot.body.worldToLocal(hit.point.clone()).y / this.wall;
    let [best, away] = [-1, NEAR];
    this.rings.forEach((ring, index) => {
      const gap = Math.abs(ring - at);
      if (gap < away) [best, away] = [index, gap];
    });
    return best;
  }
}
