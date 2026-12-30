import {
  BackSide,
  BoxGeometry,
  Color,
  DirectionalLight,
  FogExp2,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SpotLight,
  type Texture,
  Vector2,
  Vector3,
} from 'three';

import { Act, Spring, type View } from '../three/act';
import { Film } from '../three/film';
import { pause } from '../three/pause';
import { getRenderer } from '../three/renderer';
import { PIECE_COUNT } from './armour';
import { Figure } from './figure';
import { BAY, Hall } from './hall';
import { createArmourIron, createIron } from './iron';
import type { House } from './palette';
import { Rings } from './rings';
import { Seal, type SealFacts } from './seal';
import { getShapes, type Shapes } from './shapes';
import { mix, step } from './skin';

/** Where in the hall the page is. */
export type Place =
  | { kind: 'opening' | 'about' | 'study' | 'audience' }
  | { kind: 'seal'; index: number }
  | { kind: 'armour'; worn: number }
  | { kind: 'rings' };

export type Story = {
  house: House;
  seals: readonly SealFacts[];
  /** The skills, group by group. */
  groups: readonly (readonly string[])[];
  font: string;
};

/** The seals hang to the right of the throne, one in front of each window. The rings are on the left. */
const SEAL_FROM = BAY * 1.5;
const RINGS_AT = -BAY * 1.5;

type Shot = { eye: readonly [number, number, number]; aim: readonly [number, number, number] };

const SHOTS: Record<Place['kind'], Shot> = {
  opening: { eye: [0, -0.4, 9.6], aim: [0, -0.22, 0] },
  about: { eye: [-2.1, -1.05, 8], aim: [0, 0, 0] },
  seal: { eye: [0, 0.1, 7.1], aim: [0, 0, 0] },
  armour: { eye: [0.9, -1.15, 11.6], aim: [0, -1.15, 0] },
  rings: { eye: [0, 0.35, 8.8], aim: [0, 0, 0] },
  study: { eye: [2.4, -1.9, 13.5], aim: [0, 0.35, -3] },
  audience: { eye: [1.45, -1.35, 9.3], aim: [0, -0.52, 0] },
};
/** Half of what has to fit in the picture, sideways, for each shot. */
const HALF_WIDE: Partial<Record<Place['kind'], number>> = { seal: 1.78, rings: 2.2, armour: 2.3 };

/** With the text below, as on a phone, everything stands higher by this share of the picture. */
const RAISED = 0.2;

const toKey = (place: Place) => (place.kind === 'seal' ? `seal${place.index}` : place.kind);

/** Lamps nobody sees but the iron: it mirrors a cold window, a warm torch and the light of the house. */
function createReflections(house: House): Texture | null {
  const renderer = getRenderer();
  if (!renderer) return null;
  const room = new Scene();
  const [plane, box] = [new PlaneGeometry(), new BoxGeometry()];
  const dark = new Mesh(
    box,
    new MeshBasicMaterial({ color: new Color(0.012, 0.014, 0.016), side: BackSide }),
  );
  dark.scale.setScalar(20);
  room.add(dark);
  const lamp = (
    strength: number,
    color: string,
    at: [number, number, number],
    wide: number,
    high: number,
  ) => {
    const light = new Mesh(
      plane,
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength) }),
    );
    light.position.set(...at);
    light.scale.set(wide, high, 1);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  lamp(4.2, '#e8f1ff', [-5, 3, 3.4], 1.9, 5.5);
  lamp(3, house.moon, [5.5, 2, -1], 1.8, 6);
  lamp(0.3, house.light, [1.5, -4.8, 3.5], 5, 1.4);
  lamp(1.5, '#ffd9a8', [4.6, 0.5, 4], 0.9, 3.2);
  lamp(4, house.moon, [0, 7, -2], 4, 2);
  // A wide and weak one in front, or a chin would mirror nothing but the floor.
  lamp(0.5, '#e3ebf5', [-1, -2.6, 7], 6, 3.4);
  const maker = new PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.01);
  maker.dispose();
  plane.dispose();
  box.dispose();
  return texture;
}

/** Makes the hall in steps, so the page can be read and scrolled meanwhile. */
export async function createRealm(story: Story): Promise<Realm> {
  getRenderer();
  await pause();
  const reflections = createReflections(story.house);
  await pause();
  return new Realm(story, reflections, await getShapes());
}

/** The whole castle as one scene. The page tells it where to be, and the camera goes there. */
export class Realm extends Act {
  private readonly film: Film;
  private readonly figure: Figure;
  private readonly seals: Seal[];
  private readonly rings: Rings;
  private readonly hall: Hall;
  private readonly key: SpotLight;
  private readonly rim: DirectionalLight;
  private readonly eye = new Vector3(0, -0.2, 11.5);
  private readonly aimAt = new Vector3(0, -0.1, 0);
  private readonly side = new Spring(0, 26, 10);
  private readonly turning = new Spring(0, 30, 6);
  private time = 0;
  private place: Place = { kind: 'opening' };
  private shown: string | null = null;
  private far = 1;
  /** Where the text is: -1 left of the picture, 1 right of it, and 0 below. */
  textSide = 0;
  /** The project whose seal is shown, or -1. */
  get sealIndex(): number {
    return this.place.kind === 'seal' ? this.place.index : -1;
  }
  /** The ray and the ring somebody points at, or -1. */
  ray = -1;
  ring = -1;
  attention = { x: 0, y: 0 };
  /** Whether a pointer is on the figure, and whether it holds the mask. */
  grip = { isNear: false, isHeld: false };

  constructor(
    { house, seals, groups, font }: Story,
    private readonly reflections: Texture | null,
    shapes: Shapes,
  ) {
    super();
    this.camera.fov = 27;
    this.scene.background = new Color(house.night);
    this.scene.fog = new FogExp2(house.night, 0.034);
    this.scene.environment = reflections;
    this.scene.environmentIntensity = 1.15;

    this.key = new SpotLight('#dfeaff', 74, 0, 0.5, 0.7);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -0.0008;
    this.key.shadow.normalBias = 0.03;
    this.rim = new DirectionalLight(house.moon, 1.7);
    this.scene.add(this.key, this.key.target, this.rim, this.rim.target);

    const metals = {
      iron: createArmourIron(house.iron, house.gilt),
      dark: createArmourIron('#565c5a', house.gilt),
      gilt: createIron(house.gilt, { roughness: 0.26 }),
    };
    this.figure = new Figure(house, metals, shapes);
    this.seals = seals.map((facts, index) => {
      const seal = new Seal(facts, metals, house);
      seal.body.position.x = SEAL_FROM + index * BAY;
      seal.body.scale.setScalar(1.3);
      return seal;
    });
    this.rings = new Rings(groups, font, metals.gilt, house);
    this.rings.body.position.x = RINGS_AT;
    this.hall = new Hall(house, RINGS_AT, SEAL_FROM + Math.max(0, seals.length - 1) * BAY);
    this.scene.add(this.hall.body, this.figure.body, this.rings.body, ...this.seals.map(({ body }) => body));
    this.film = new Film(this.scene, this.camera);
  }

  go(place: Place): void {
    this.place = place;
  }

  override prepare(): Promise<void> {
    return this.film.compile();
  }

  override draw(canvas: HTMLCanvasElement): boolean {
    const cut = this.far;
    return this.film.render(canvas, 1.02 * mix(0.35, 1, cut), 0.5);
  }

  step(seconds: number, view: View): boolean {
    const isPlain = view.isCalm || view.isStill;
    this.time += seconds;
    const { place } = this;
    const isTravelling = this.travel(seconds, isPlain);
    const worn =
      place.kind === 'armour'
        ? place.worn * PIECE_COUNT
        : place.kind === 'opening' || place.kind === 'about'
          ? 0
          : PIECE_COUNT;
    const isAwake = this.figure.step(seconds, this.time, worn, this.attention, this.grip, isPlain);
    this.far = isPlain ? 1 : step(this.figure.age, 0, 1.6);

    const { x } = this.eye;
    this.figure.body.visible = Math.abs(x) < BAY;
    this.rings.body.visible = Math.abs(x - RINGS_AT) < BAY;
    const isRinging = this.rings.step(seconds, this.time, this.ring, isPlain);
    let isForging = this.turning.step(seconds, 0);
    this.seals.forEach((seal, index) => {
      const isHere = place.kind === 'seal' && place.index === index;
      seal.body.visible = Math.abs(x - seal.body.position.x) < BAY * 1.1;
      if (!seal.body.visible) return;
      const sway = isPlain ? 0 : Math.sin(this.time * 0.55 + index) * 0.16;
      seal.body.rotation.set(
        isHere ? -this.attention.y * 0.14 : 0,
        (this.textSide > 0 ? 0.3 : -0.3) + sway + (isHere ? this.turning.value + this.attention.x * 0.24 : 0),
        0,
      );
      if (seal.step(seconds, this.time, isHere ? this.ray : -1, isPlain)) isForging = true;
    });
    this.hall.step(isPlain ? 2 : this.time, x);
    this.shine(x);
    const isBusy = isTravelling || isAwake || isRinging || isForging;
    this.isResting = !isBusy;
    return !isPlain || isBusy;
  }

  /** The camera flies to where the page is, and leaves room on the side where the text stands. */
  private travel(seconds: number, isPlain: boolean): boolean {
    const { place } = this;
    const shot = SHOTS[place.kind];
    const at = place.kind === 'seal' ? SEAL_FROM + place.index * BAY : place.kind === 'rings' ? RINGS_AT : 0;
    const half =
      Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * (this.textSide === 0 ? 1 : 0.56);
    const wide = HALF_WIDE[place.kind] ?? 1.45;
    const back = Math.max(1, wide / half / shot.eye[2]);
    const flip = place.kind === 'about' && this.textSide > 0 ? -1 : 1;
    const eye = new Vector3(at + shot.eye[0] * flip, shot.eye[1], shot.eye[2] * back);
    const aim = new Vector3(at + shot.aim[0], shot.aim[1], shot.aim[2]);
    const isCut = isPlain || this.shown === null;
    if (isPlain || (this.shown === null && place.kind !== 'opening')) {
      this.eye.copy(eye);
      this.aimAt.copy(aim);
      this.side.value = this.textSide;
    }
    this.shown = toKey(place);
    const share = isCut && isPlain ? 1 : 1 - Math.exp(-seconds * 2.7);
    this.eye.lerp(eye, share);
    this.aimAt.lerp(aim, share);
    const isSliding = this.side.step(seconds, this.textSide);
    if (isPlain) this.side.value = this.textSide;

    const drift = isPlain ? 0 : 1;
    this.camera.position.set(
      this.eye.x + (Math.sin(this.time * 0.23) * 0.09 + this.attention.x * 0.16) * drift,
      this.eye.y + (Math.cos(this.time * 0.19) * 0.05 + this.attention.y * 0.07) * drift,
      this.eye.z,
    );
    this.camera.lookAt(this.aimAt);
    // The middle of the picture moves away from the text, by about a quarter of its width.
    const [across, down] = [
      this.side.value * this.width * 0.225,
      this.textSide === 0 ? this.height * RAISED : 0,
    ];
    this.camera.setViewOffset(this.width, this.height, across, down, this.width, this.height);
    return isSliding || this.eye.distanceTo(eye) > 0.002;
  }

  private shine(x: number) {
    this.key.position.set(x - 4, 4.6, 6.4);
    this.key.target.position.set(x, -0.7, 0);
    this.rim.position.set(x + 3.4, 3, -4);
    this.rim.target.position.set(x, -0.4, 0);
  }

  /** What is at a point of the picture: the mask, the figure under it, or a ray of the seal that is shown. */
  find(x: number, y: number): 'mask' | 'figure' | number | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x, y), this.camera);
    const { place } = this;
    if (place.kind === 'seal') {
      const seal = this.seals[place.index];
      const [hit] = seal ? ray.intersectObject(seal.body, true) : [];
      if (!seal || !hit) return null;
      const { x: across, y: up } = seal.body.worldToLocal(hit.point.clone());
      return seal.find(across, up);
    }
    if (place.kind === 'rings') return null;
    const { direction, origin } = ray.ray;
    const along = -origin.z / direction.z;
    const [across, up] = [origin.x + direction.x * along, origin.y + direction.y * along];
    if (up > -1.25 && up < 1.5) return Math.abs(across) < 1.1 ? 'mask' : null;
    return Math.abs(across) < 1.9 && up < 0 ? 'figure' : null;
  }

  strike(): void {
    this.figure.strike();
  }

  notice(): void {
    this.figure.notice();
  }

  receive(): void {
    this.figure.nod();
  }

  /** A push spins the seal around like a coin on a string. */
  push(by: number): void {
    this.turning.speed += by * 9;
  }

  override dispose(): void {
    this.film.dispose();
    super.dispose();
    this.reflections?.dispose();
  }
}
