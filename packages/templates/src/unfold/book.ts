import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  type Material,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  type Texture,
  Vector2,
} from 'three';

import type { Card } from './card';
import { foldCard, getTurn } from './fold';
import type { Papers } from './palette';
import { Pen } from './pen';
import { PAGE, printCover, printGround } from './prints';
import { compile, render } from '../three/renderer';
import { cutScene } from './scenes';
import type { Spread } from './spreads';

/** How thick one leaf of the book is. It is a board book. */
const LEAF = 0.042;
/** Pixels for each unit of a card. */
const CARD_DENSITY = 190;

export type View = {
  /** Leaves turned so far: 0 is the closed book, 1 the first spread, 1.5 halfway to the second. */
  progress: number;
  /** How far the reader leans to one side, in radians. */
  around: number;
  /** 0 with the lamp on, 1 with it off. */
  night: number;
};

/** A card that stands in the book now, and how far it leans because somebody touched it. */
export type Piece = {
  card: Card;
  mesh: Mesh<BufferGeometry, MeshLambertMaterial>;
  lean: number;
  speed: number;
};

type Stand = {
  group: Group;
  /** The two pages, and what is glued to them. */
  left: Group;
  right: Group;
  cards: Group;
  pieces: Piece[];
  textures: Texture[];
};

type BookOptions = { name: string; spreads: readonly Spread[]; papers: Papers; font: string };

const smooth = (value: number) => value * value * (3 - 2 * value);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/**
 * A pop-up book in three dimensions. It knows how to look at any moment and nothing about time: who
 * uses it sets a view, and calls `draw`. Scenes are cut when their pages are about to open, and
 * thrown away after they closed.
 */
export class Book {
  private readonly options: BookOptions;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(24, 1, 1, 60);
  private readonly leaves: Mesh[] = [];
  private readonly stands = new Map<number, Stand>();
  private readonly sun = new DirectionalLight('#ffffff', 2.3);
  private readonly sky: HemisphereLight;
  private readonly owned: { dispose: () => void }[] = [];
  private readonly day = { sun: new Color('#fff6e4'), sky: new Color('#ffffff') };
  private readonly dark = { sun: new Color('#a9b8ff'), sky: new Color('#a9b0e6') };
  private night = 0;

  constructor(options: BookOptions) {
    this.options = options;
    const { papers, spreads, name, font } = options;
    this.sky = new HemisphereLight('#ffffff', papers.table, 1.9);

    this.sun.position.set(-3.2, 7.5, 4.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1536, 1536);
    this.sun.shadow.radius = 5;
    this.sun.shadow.normalBias = 0.02;
    Object.assign(this.sun.shadow.camera, {
      left: -4.6,
      right: 4.6,
      top: 4.2,
      bottom: -4.2,
      near: 1,
      far: 18,
    });
    this.scene.add(this.sun, this.sky);

    const table = new Mesh(
      this.own(new PlaneGeometry(30, 30)),
      this.own(new ShadowMaterial({ opacity: 0.2 })),
    );
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);

    const shape = this.own(
      new BoxGeometry(PAGE.width, LEAF * 0.88, PAGE.depth).translate(PAGE.width / 2, 0, 0),
    );
    const board = this.own(new MeshLambertMaterial({ color: papers.pale }));
    const cover = this.own(this.toTexture(printCover(name, papers, font)));
    const covers = [
      this.own(new MeshLambertMaterial({ color: papers.pop })),
      this.own(new MeshLambertMaterial({ map: cover })),
    ] as const;
    // The sides of a box: right, left, top, bottom, front, back.
    const front = [covers[0], covers[0], covers[1], board, covers[0], covers[0]];
    for (let index = 0; index <= spreads.length; index++) {
      const isOutside = index === 0 || index === spreads.length;
      const leaf = new Mesh<BoxGeometry, Material | Material[]>(
        shape,
        index === 0 ? front : isOutside ? covers[0] : board,
      );
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      this.leaves.push(leaf);
      this.scene.add(leaf);
    }
  }

  /** Puts every leaf, card and light where they belong. */
  set({ progress, around, night }: View) {
    const { spreads, papers } = this.options;
    const total = this.leaves.length;
    this.night = night;

    // A stack of pages lies on either side. The spine is as high as the higher one, and the other tilts to it.
    const [left, right] = [progress * LEAF, (total - progress) * LEAF];
    const spine = Math.max(left, right);
    const tilt = (high: number) => Math.asin(Math.min(0.5, (spine - high) / PAGE.width));
    const [restLeft, restRight] = [Math.PI + tilt(Math.max(left, LEAF)), -tilt(right)];

    const angles = this.leaves.map((leaf, index) => {
      const angle = mix(restRight, restLeft, smooth(getTurn(index, progress)));
      const below = Math.max(0, index - progress, progress - 1 - index) * LEAF;
      leaf.position.y = spine - below - LEAF / 2;
      leaf.rotation.z = angle;
      return angle;
    });

    for (let index = 0; index < spreads.length; index++) {
      const isOpen = progress > index + 0.004 && progress < index + 1.996;
      if (!isOpen) {
        // Kept while its neighbours are read: going back is as likely as going on.
        if (Math.abs(progress - index - 1) > 1.6) this.close(index);
        else this.stands.get(index)?.group.removeFromParent();
        continue;
      }
      const stand = this.stands.get(index) ?? this.open(index);
      if (!stand.group.parent) this.scene.add(stand.group);
      const [leftPage, rightPage] = [angles[index] ?? Math.PI, angles[index + 1] ?? 0];
      stand.left.rotation.z = leftPage - Math.PI;
      stand.right.rotation.z = rightPage;
      // Each page is a side of a leaf that has some thickness. Closed, the scene lies between two leaves.
      const [over, under] = [
        this.leaves[index]?.position.y ?? spine,
        this.leaves[index + 1]?.position.y ?? 0,
      ];
      stand.left.position.set((Math.sin(leftPage) * LEAF) / 2, over - (Math.cos(leftPage) * LEAF) / 2, 0);
      stand.right.position.set(
        (-Math.sin(rightPage) * LEAF) / 2,
        under + (Math.cos(rightPage) * LEAF) / 2,
        0,
      );
      stand.cards.position.lerpVectors(stand.left.position, stand.right.position, 0.5);
      for (const piece of stand.pieces) this.fold(piece, leftPage, rightPage);
    }

    this.sun.intensity = mix(2.3, 0.8, night);
    this.sky.intensity = mix(1.95, 1.15, night);
    this.sun.color.lerpColors(this.day.sun, this.dark.sun, night);
    this.sky.color.lerpColors(this.day.sky, this.dark.sky, night);
    this.sky.groundColor.set(night > 0.5 ? papers.tableNight : papers.table);

    // Seen from further up while a page turns, and from the front of the scene once it lies.
    const turning = Math.sin(Math.PI * Math.min(1, Math.max(0, progress % 1)));
    const up = mix(mix(0.9, 0.5, Math.min(1, progress)), 0.72, progress > 1 ? turning : 0);
    const away = this.getDistance();
    const x = mix(PAGE.width / 2, 0, smooth(Math.min(1, progress)));
    this.camera.position.set(
      x + Math.sin(around) * Math.cos(up) * away,
      0.7 + Math.sin(up) * away,
      Math.cos(around) * Math.cos(up) * away,
    );
    this.camera.lookAt(x, 0.72, 0);
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  /** Before the first picture: has the graphics card build everything while the page goes on. */
  prepare(): Promise<void> {
    return compile(this.scene, this.camera);
  }

  /** Draws into a canvas. False where the browser has no way to draw this. */
  draw(canvas: HTMLCanvasElement): boolean {
    return render(this.scene, this.camera, canvas);
  }

  /** The card under a point of the picture, each from -1 to 1. Holes in a card let a finger through. */
  find(x: number, y: number): Piece | null {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(x, y), this.camera);
    const pieces = this.pieces();
    pieces.forEach(({ mesh }) => mesh.geometry.computeBoundingSphere());
    for (const hit of ray.intersectObjects(
      pieces.map(({ mesh }) => mesh),
      false,
    )) {
      const piece = pieces.find(({ mesh }) => mesh === hit.object);
      const image: unknown = piece?.mesh.material.map?.image;
      if (!piece || !hit.uv || !(image instanceof HTMLCanvasElement)) continue;
      const pixel = image
        .getContext('2d')
        ?.getImageData(
          Math.floor(hit.uv.x * (image.width - 1)),
          Math.floor((1 - hit.uv.y) * (image.height - 1)),
          1,
          1,
        );
      if ((pixel?.data[3] ?? 0) > 100) return piece;
    }
    return null;
  }

  /** Every card that stands now. */
  pieces(): Piece[] {
    return [...this.stands.values()].filter(({ group }) => group.parent).flatMap(({ pieces }) => pieces);
  }

  dispose() {
    [...this.stands.keys()].forEach((index) => this.close(index));
    this.owned.forEach((thing) => thing.dispose());
    this.sun.dispose();
  }

  private own<T extends { dispose: () => void }>(thing: T): T {
    this.owned.push(thing);
    return thing;
  }

  private toTexture(canvas: HTMLCanvasElement): CanvasTexture {
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  /** Far enough away for the whole width of the book, or for the whole height of a scene. */
  private getDistance(): number {
    const half = Math.tan((this.camera.fov * Math.PI) / 360);
    return Math.max(3.3 / (half * this.camera.aspect), 2.05 / half) + 1.7;
  }

  /** Cuts a scene and prints its pages. */
  private open(index: number): Stand {
    const spread = this.options.spreads[index];
    const { papers, font } = this.options;
    const group = new Group();
    const [left, right, cards] = [new Group(), new Group(), new Group()];
    const stand: Stand = { group, left, right, cards, pieces: [], textures: [] };
    this.stands.set(index, stand);
    group.add(left, right, cards);
    if (!spread) return stand;

    const ground = this.toTexture(printGround(spread.ground, papers, spread.id));
    stand.textures.push(ground);
    for (const [half, from] of [
      [left, 0],
      [right, 0.5],
    ] as const) {
      const shape = new PlaneGeometry(PAGE.width, PAGE.depth).rotateX(-Math.PI / 2);
      shape.translate((from === 0 ? -1 : 1) * (PAGE.width / 2), 0.002, 0);
      const uv = shape.getAttribute('uv');
      for (let at = 0; at < uv.count; at++) uv.setX(at, from + uv.getX(at) / 2);
      const page = new Mesh(shape, new MeshLambertMaterial({ map: ground }));
      page.receiveShadow = true;
      half.add(page);
    }

    for (const card of cutScene(spread.subject)) {
      const pen = new Pen({ papers, width: card.width, height: card.height, font });
      card.draw(pen);
      const { colour, light } = pen.finish(CARD_DENSITY);
      const map = this.toTexture(colour);
      const glow = light ? this.toTexture(light) : null;
      stand.textures.push(map, ...(glow ? [glow] : []));
      const material = new MeshLambertMaterial({
        map,
        alphaTest: 0.5,
        side: DoubleSide,
        alphaToCoverage: true,
        ...(glow ? { emissive: '#ffffff', emissiveMap: glow } : {}),
      });
      const mesh = new Mesh(createCardShape(), material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      cards.add(mesh);
      stand.pieces.push({ card, mesh, lean: 0, speed: 0 });
    }
    return stand;
  }

  private close(index: number) {
    const stand = this.stands.get(index);
    if (!stand) return;
    this.stands.delete(index);
    stand.group.removeFromParent();
    stand.textures.forEach((texture) => texture.dispose());
    stand.group.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      (part.geometry as BufferGeometry).dispose();
      (part.material as Material).dispose();
    });
  }

  private fold({ card, mesh, lean }: Piece, leftPage: number, rightPage: number) {
    const { foot, top, left, right } = foldCard(card, leftPage, rightPage, lean);
    const corners = [left.foot, foot, top, left.top, foot, right.foot, right.top, top];
    const position = mesh.geometry.getAttribute('position');
    corners.forEach(([x, y, z], at) => position.setXYZ(at, x, y, z));
    position.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
    mesh.material.emissiveIntensity = mesh.material.emissiveMap ? this.night * 1.15 : 0;
  }
}

/** A card with a crease: two halves that share no corners, so that each catches the light on its own. */
function createCardShape(): BufferGeometry {
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(8 * 3), 3));
  shape.setAttribute(
    'uv',
    new BufferAttribute(new Float32Array([0, 0, 0.5, 0, 0.5, 1, 0, 1, 0.5, 0, 1, 0, 1, 1, 0.5, 1]), 2),
  );
  shape.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return shape;
}
