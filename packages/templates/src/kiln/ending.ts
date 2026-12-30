import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  TorusGeometry,
  Vector2,
} from 'three';

import { Act, castShadows, Spring, type View } from '../three/act';
import type { Clay } from './clay';
import type { Studio } from './glazes';
import { createPiece, LivePot } from './pots';
import { Roll } from './roll';
import { getForm, radiusAt, THROWN } from './shape';
import { createGround, lightRoom } from './studio';

/** Where the other pieces stand, behind the pot in the middle: across, back and how big. */
const PLACES = [
  [-1.42, -0.95, 0.72],
  [1.45, -0.8, 0.66],
  [-0.58, -1.75, 0.8],
  [0.72, -1.85, 0.78],
  [-2.15, -1.9, 0.74],
  [2.2, -1.85, 0.72],
] as const;
const HALF_WIDE = 2.15;
/** How far the pots turn while the page scrolls past them, in radians. */
const ROLLED = 5;
const FALL_FROM = 3.6;
const GRAVITY = 9;

/** Out of the kiln: the pot from the wheel, finished, with the other pieces around it. */
export class Ending extends Act {
  private readonly pot: LivePot;
  private readonly note: Group;
  private readonly settle = new Spring(0, 260, 9);
  private drop: { y: number; speed: number } | null = null;
  private hasNote = false;
  private readonly others: Group[] = [];
  private readonly roll = new Roll();
  private angle = 0.4;
  private spin = 0;

  constructor(
    private readonly clay: Clay,
    studio: Studio,
    pieces: readonly { ringCount: number; seed: number }[],
  ) {
    super();
    lightRoom(this.scene, 3.4);
    this.pot = new LivePot(studio);
    this.pot.turn(THROWN, clay.touch);
    this.pot.material.uniforms.uLine.value = 0.14;
    this.scene.add(this.pot.body, createGround(0.2));
    pieces.slice(0, PLACES.length).forEach(({ ringCount, seed }, index) => {
      const place = PLACES[index];
      const glaze = studio.glazes[index % studio.glazes.length];
      if (!place || !glaze) return;
      const { body } = createPiece(getForm(index), ringCount, glaze, studio, seed);
      body.position.set(place[0], 0, place[1]);
      body.scale.setScalar(place[2]);
      body.rotation.y = index * 1.3;
      this.scene.add(body);
      this.others.push(body);
    });
    this.note = createNote(studio);
    this.note.visible = false;
    this.scene.add(this.note);
  }

  step(seconds: number, view: View): boolean {
    const isPlain = view.isCalm || view.isStill;
    const { height } = this.pot.curve;
    const inside = height * 0.86;
    if (this.drop) {
      this.drop.speed += GRAVITY * seconds;
      this.drop.y -= this.drop.speed * seconds;
      if (this.drop.y <= inside || isPlain) {
        // It lands on the floor of the pot, and the pot feels it.
        if (!isPlain) this.settle.speed = 1.1;
        this.drop = null;
      }
    }
    const isSettling = this.settle.step(seconds, 0);
    this.note.visible = this.drop !== null || this.hasNote;
    this.note.position.set(0.04, this.drop?.y ?? inside, 0);
    this.note.rotation.set(0, this.angle, this.drop ? 0.05 + Math.max(0, this.drop.y - 2) * 0.5 : 0.1);
    this.pot.body.scale.set(1 + this.settle.value * 0.5, 1 - this.settle.value, 1 + this.settle.value * 0.5);
    this.pot.body.rotation.z = this.settle.value * 0.4;
    this.spin *= Math.exp(-seconds * 1.6);
    if (!isPlain) this.angle += (0.14 + this.spin) * seconds;
    const rolled = this.roll.step(seconds, view.progress, isPlain) * ROLLED;
    this.angle += rolled;
    for (const [index, body] of this.others.entries()) body.rotation.y += rolled * (index % 2 ? -0.7 : 0.7);
    this.pot.body.rotation.y = this.angle;

    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    const far = Math.max(6.6, HALF_WIDE / (half * this.camera.aspect));
    this.camera.position.set(0, 2.35, far);
    this.camera.lookAt(0, 0.86, 0);
    return !isPlain || isSettling || this.drop !== null;
  }

  reshape(): void {
    this.pot.turn(THROWN, this.clay.touch);
    // A narrow neck takes a narrow note.
    this.note.scale.setScalar(Math.min(1, radiusAt(this.pot.curve, 0.93) / 0.24));
  }

  /** Whether a point of the picture is on the pot in the middle. */
  isOnPot(x: number, y: number): boolean {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x, y), this.camera);
    return ray.intersectObject(this.pot.body, true).length > 0;
  }

  turn(by: number): void {
    this.angle += by * 3.2;
    this.spin = Math.max(-9, Math.min(9, by * 90));
  }

  /** A message arrived: a rolled note falls into the pot and stays there. */
  receive(): void {
    this.hasNote = true;
    this.drop = { y: FALL_FROM, speed: 0 };
  }
}

/** A sheet of paper, rolled up and tied. */
function createNote(studio: Studio): Group {
  const note = new Group();
  const paper = new MeshStandardMaterial({ color: '#fbf8ef', roughness: 0.85 });
  const roll = new Mesh(new CylinderGeometry(0.085, 0.085, 0.92, 28), paper);
  const flap = new Mesh(new CylinderGeometry(0.1, 0.1, 0.92, 28, 1, true, 0, 4.6), paper);
  const ribbon = new Mesh(
    new TorusGeometry(0.1, 0.014, 10, 40),
    new MeshStandardMaterial({ color: studio.glazes[0].pool, roughness: 0.6 }),
  );
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = 0.16;
  note.add(roll, flap, ribbon);
  castShadows(note);
  return note;
}
