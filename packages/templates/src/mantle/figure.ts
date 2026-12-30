import { Color, DoubleSide, Group, type Material, Mesh, MeshStandardMaterial, PointLight } from 'three';

import { ease, Spring } from '../three/act';
import { createArmour, createChain, createClasp, PIECE_COUNT } from './armour';
import { type Cloth, createCloth, createTunic } from './cloth';
import { Dressing } from './dressing';
import { type Grip, LIT_AT, Mask } from './mask';
import type { House } from './palette';
import type { Shapes } from './shapes';
import type { Point } from './skin';
import { Sparks } from './sparks';
import { Within } from './within';

export type Attention = {
  /** Where to look, -1 to 1 both ways. */
  x: number;
  y: number;
};

/** Whoever wears the mask: a hood, a cloak, and an armour that is not there until it has been earned. */
export class Figure {
  readonly body = new Group();
  private readonly head = new Group();
  private readonly hood: Mesh;
  private readonly mantle: Mesh;
  /** How far the hood has fallen over the brow, and the cloak over the shoulders. */
  private readonly drop = new Spring(0, 34, 6);
  private readonly settle = new Spring(0, 26, 6);
  private readonly mask: Mask;
  private readonly within: Within;
  private readonly dressing: Dressing;
  private readonly sparks: Sparks;
  private readonly cloth: Cloth;
  /** The light of the eyes on the cloth around them. */
  private readonly light: PointLight;
  /** A lamp that goes with the pointer, and shows the iron from another side. */
  private readonly lamp: PointLight;
  /** Lights up where a latch has just closed. */
  private readonly flash: PointLight;
  private readonly yaw = new Spring(0, 42, 11);
  private readonly pitch = new Spring(0, 42, 11);
  private readonly nodding = new Spring(0, 90, 9);
  private readonly rolling = new Spring(0, 90, 9);
  private readonly shove = new Spring(0, 160, 13);
  private surge = 0;
  private flicker = 0;
  private near = 0;
  private hasLit = false;
  /** How long the mask has been closing. */
  age = 0;

  constructor(house: House, metals: { iron: Material; dark: Material; gilt: Material }, shapes: Shapes) {
    this.sparks = new Sparks(house.light);
    this.mask = new Mask(house, shapes.plates, this.sparks, (from, strength) =>
      this.takeBlow(from, strength),
    );
    this.within = new Within(house.light);
    this.head.add(this.within.body, this.mask.body);

    this.cloth = createCloth(house);
    this.hood = new Mesh(shapes.hood, this.cloth);
    this.mantle = new Mesh(shapes.mantle, this.cloth);
    const tunic = new Mesh(
      createTunic(),
      new MeshStandardMaterial({
        color: new Color(house.fold).multiplyScalar(0.8),
        roughness: 1,
        side: DoubleSide,
      }),
    );
    const collar = new Mesh(shapes.collar, metals.dark);
    for (const part of [this.hood, this.mantle, tunic, collar]) part.castShadow = part.receiveShadow = true;

    const pieces = createArmour(metals);
    this.dressing = new Dressing(pieces, ({ at, from }) => {
      this.sparks.throw(at, { count: 22, pace: 1.1, way: [from[0] * 0.35, from[1] * 0.3, 0.7] });
      this.flash.position.set(...at);
      this.flash.position.z += 0.7;
      this.flash.intensity = 8;
      this.shove.speed -= 0.34;
      this.rolling.speed -= Math.sign(from[0]) * 0.16;
      this.nodding.speed += 0.22;
    });
    const clasps = [-1, 1].map((side) => new Mesh(createClasp(side), metals.gilt));
    for (const clasp of clasps) clasp.castShadow = clasp.receiveShadow = true;

    this.light = new PointLight(house.light, 0, 7, 1.6);
    this.light.position.set(0, -0.35, 1.25);
    this.lamp = new PointLight('#f2f5ff', 0, 7, 1.4);
    this.flash = new PointLight('#ffe2b0', 0, 4, 1.7);
    this.body.add(
      this.head,
      this.hood,
      this.mantle,
      tunic,
      collar,
      ...clasps,
      createChain(metals.gilt),
      this.light,
      this.lamp,
      this.flash,
      this.sparks.mesh,
      ...pieces.map(({ body }) => body),
    );
  }

  /** Light runs through everything once: somebody touched the figure, or a message arrived. */
  strike(strength = 1): void {
    this.surge = Math.max(this.surge, strength);
    this.sparks.throw([0, 0, 0.95], { count: Math.round(26 * strength), pace: 1.1 });
  }

  /** The eyes catch every letter that is typed. */
  notice(): void {
    this.flicker = 1;
  }

  nod(): void {
    this.nodding.speed = 2.6;
    this.strike(1.2);
  }

  /** A plate has hit the face: the head gives, away from the side it came from. */
  private takeBlow([x, y]: Point, strength: number): void {
    this.shove.speed -= 0.55 * strength;
    this.yaw.speed -= Math.sign(Math.round(x * 4)) * 1.5 * strength;
    this.nodding.speed -= Math.sign(Math.round(y * 4)) * 0.8 * strength;
    this.rolling.speed += x * 0.9 * strength;
    if (this.hasLit) this.surge = Math.max(this.surge, 0.5 * strength);
  }

  /**
   * `worn` is how many pieces of the armour are on. `isPlain` shows how things end, and nothing on the
   * way there.
   */
  step(
    seconds: number,
    time: number,
    worn: number,
    attention: Attention,
    grip: Grip,
    isPlain: boolean,
  ): boolean {
    this.age = isPlain ? 99 : this.age + seconds;
    if (this.age > LIT_AT && !this.hasLit) {
      this.hasLit = true;
      if (!isPlain) this.strike(1);
    }
    this.surge = Math.max(0, this.surge - seconds * 0.9);
    this.flicker = Math.max(0, this.flicker - seconds * 5);
    this.flash.intensity *= Math.exp(-seconds * 9);
    if (this.flash.intensity < 0.02) this.flash.intensity = 0;
    const lit = isPlain ? 1 : ease(this.age, LIT_AT, LIT_AT + 0.35);
    const isMasking = this.mask.step(seconds, time, lit * (0.012 + this.surge * 1.3), grip, isPlain);
    const { bare, strain } = this.mask;
    const breath = isPlain ? 0 : Math.sin(time * 1.3) * 0.08;
    const power = lit * (1 + breath + this.surge * 0.9 + this.flicker * 0.6 + strain * 0.35 + bare * 0.35);
    const wild = Math.min(1, this.surge * 0.8 + strain * 0.5 + bare * 0.4 + this.near * 0.25);
    this.within.step(time, isPlain ? power * 0.95 : power, isPlain ? 0 : wild, bare, attention);
    this.light.intensity = lit * (this.surge * 3.6 + strain * 0.5 + bare * 1.7);

    const near = grip.isNear && !isPlain ? 1 : 0;
    this.near += (near - this.near) * (1 - Math.exp(-seconds * 5));
    this.lamp.intensity = this.near * 1.7;
    this.lamp.position.set(attention.x * 2.2, attention.y * 1.6 + 0.2, 2.1);

    const isTurning = [
      this.yaw.step(seconds, attention.x * 0.4),
      this.pitch.step(seconds, -attention.y * 0.24 - strain * 0.09),
      this.nodding.step(seconds, 0),
      this.rolling.step(seconds, 0),
      this.shove.step(seconds, 0),
      // It is thrown back for the plates, and falls once they are shut.
      this.drop.step(seconds, this.age > LIT_AT + 0.3 ? Math.max(0, 1 - bare * 1.8 - strain * 0.12) : 0),
      this.settle.step(seconds, worn >= PIECE_COUNT - 0.5 ? 1 : 0),
      Math.abs(near - this.near) > 0.004,
    ].some(Boolean);
    if (isPlain) {
      this.yaw.value = attention.x * 0.4;
      this.pitch.value = -attention.y * 0.24;
      this.drop.value = 1;
      this.settle.value = worn >= PIECE_COUNT - 0.5 ? 1 : 0;
    }
    this.head.rotation.set(this.pitch.value + this.nodding.value * 0.9, this.yaw.value, this.rolling.value);
    this.head.position.z = this.shove.value;
    this.hood.rotation.set(this.head.rotation.x * 0.35, this.yaw.value * 0.5, this.rolling.value * 0.5);
    this.hood.morphTargetInfluences = [this.drop.value];
    this.mantle.morphTargetInfluences = [this.settle.value];
    this.body.position.set(0, isPlain ? 0 : Math.sin(time * 0.9) * 0.012, this.shove.value * 0.6);
    this.body.rotation.z = this.rolling.value * 0.12;

    const isDressing = this.dressing.step(seconds, worn, isPlain);
    this.cloth.time.value = isPlain ? 1 : time;
    const stir = isPlain ? 0 : Math.min(1.2, this.surge + bare * 0.8);
    this.cloth.stir.value += (stir - this.cloth.stir.value) * Math.min(1, seconds * 5);
    this.sparks.step(seconds);
    return (
      isMasking ||
      isDressing ||
      isTurning ||
      this.surge > 0 ||
      this.flicker > 0 ||
      this.flash.intensity > 0 ||
      this.sparks.isBusy
    );
  }
}
