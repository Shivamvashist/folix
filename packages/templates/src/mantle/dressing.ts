import { type Group, InstancedMesh, Mesh, Vector3 } from 'three';

import { createDice } from '../three/paint';
import type { Piece } from './armour';
import type { Point } from './skin';

/** From the dark to the body, and how fast it lets go again. */
const [PUT_ON, TAKE_OFF] = [0.92, 0.5];
/** Pieces that follow each other in a second. A long way to go makes them hurry. */
const PACE = 4.2;
/** When a piece hangs just off the body, when it is let go, and when it hits. */
const [ALIGNED, LOOSE, SHUT] = [0.56, 0.74, 0.84];
/** How far off the body it hangs, as a share of the way. */
const OFF = 0.085;

export type Latch = {
  /** Where on the body it closed, and from which side. */
  at: Point;
  from: Point;
};

/**
 * Puts the armour on piece by piece. Each one flies in, hangs just off the body while it finds its
 * place, and then a latch pulls it shut.
 */
export class Dressing {
  private readonly clocks: number[];
  private readonly seats: Point[];
  private readonly dice = createDice(29);
  private reached = 0;

  constructor(
    private readonly pieces: readonly Piece[],
    private readonly onLatch: (latch: Latch) => void,
  ) {
    this.clocks = pieces.map(() => 0);
    this.seats = pieces.map(({ body }) => readSeat(body));
  }

  /** `worn` is how many pieces should be on. True while any of them is on its way. */
  step(seconds: number, worn: number, isPlain: boolean): boolean {
    const gap = worn - this.reached;
    const stride = seconds * Math.max(PACE, Math.abs(gap) * 1.4);
    this.reached = isPlain ? worn : this.reached + Math.max(-stride, Math.min(stride, gap));
    let isMoving = this.reached !== worn;
    this.pieces.forEach((piece, index) => {
      const isWanted = this.reached >= index + 0.5;
      const before = this.clocks[index] ?? 0;
      const passed = isWanted ? seconds / PUT_ON : -seconds / TAKE_OFF;
      const clock = isPlain ? Number(isWanted) : Math.min(1, Math.max(0, before + passed));
      this.clocks[index] = clock;
      if (clock !== before) isMoving = true;
      if (!isPlain && before < SHUT && clock >= SHUT)
        this.onLatch({ at: this.seats[index] ?? [0, -2, 1], from: piece.from });
      this.place(piece, clock);
    });
    return isMoving;
  }

  private place({ body, from, spin }: Piece, clock: number): void {
    body.visible = clock > 0.02;
    const away = toAway(clock);
    // It trembles while it looks for the latch.
    const isHanging = clock > ALIGNED && clock < LOOSE;
    const shake = () => (isHanging ? (this.dice() - 0.5) * 0.011 : 0);
    body.position.set(from[0] * away + shake(), from[1] * away + shake(), from[2] * away + shake());
    // It has turned the right way before it closes.
    const turn = Math.max(0, away - OFF) / (1 - OFF);
    body.rotation.set(0, spin * turn, spin * turn * 0.35 + shake());
  }
}

/** How far a piece is off the body at a point of its clock. */
function toAway(clock: number): number {
  if (clock < ALIGNED) return OFF + (1 - OFF) * (1 - clock / ALIGNED) ** 2.4;
  // Drawn back a little, as a bolt is.
  if (clock < LOOSE)
    return OFF * (1 + 0.35 * Math.sin(((clock - ALIGNED) / (LOOSE - ALIGNED)) * (Math.PI / 2)));
  if (clock < SHUT) return OFF * 1.35 * (1 - ((clock - LOOSE) / (SHUT - LOOSE)) ** 2);
  // It gives once after the blow.
  const after = (clock - SHUT) / (1 - SHUT);
  return 0.014 * Math.sin(after * Math.PI * 2) * (1 - after) ** 2;
}

/** The middle of what is seen of a piece from the front. */
function readSeat(body: Group): Point {
  const [sum, place] = [new Vector3(), new Vector3()];
  let count = 0;
  body.traverse((part) => {
    if (!(part instanceof Mesh) || part instanceof InstancedMesh) return;
    const at = part.geometry.getAttribute('position');
    for (let index = 0; index < at.count; index += 7) {
      sum.add(place.set(at.getX(index), at.getY(index), at.getZ(index)));
      count += 1;
    }
  });
  sum.divideScalar(Math.max(1, count));
  return [sum.x, sum.y, sum.z + 0.25];
}
