import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RepeatWrapping,
  Shape,
  Vector2,
} from 'three';

import { createDice, paint } from '../three/paint';
import type { House } from './palette';

/** How far apart the windows are, and where the wall they are in stands. */
export const BAY = 9;
const WALL = -8.5;
const FLOOR = -5.6;
const MOTES = 260;

/** The outline of a pointed window: two sides, and two arcs that meet at the top. */
function lancet<T extends Shape | Path>(path: T, wide: number, high: number, low: number): T {
  path.moveTo(-wide, low);
  path.lineTo(-wide, high);
  path.absarc(wide, high, wide * 2, Math.PI, (Math.PI * 2) / 3, true);
  path.absarc(-wide, high, wide * 2, Math.PI / 3, 0, true);
  path.lineTo(wide, low);
  path.closePath();
  return path;
}

/** Night outside: brighter near the moon, with thin cloud in front of it. */
function paintSky(house: House): CanvasTexture {
  return paint(512, 1024, (pen) => {
    const moon = new Color(house.moon);
    const at = (strength: number) => `#${moon.clone().multiplyScalar(strength).getHexString()}`;
    const sky = pen.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, at(0.1));
    sky.addColorStop(0.45, at(0.3));
    sky.addColorStop(1, at(0.06));
    pen.fillStyle = sky;
    pen.fillRect(0, 0, 512, 1024);
    const halo = pen.createRadialGradient(256, 380, 10, 256, 380, 420);
    halo.addColorStop(0, at(0.95));
    halo.addColorStop(0.3, at(0.48));
    halo.addColorStop(1, 'transparent');
    pen.globalAlpha = 0.85;
    pen.fillStyle = halo;
    pen.fillRect(0, 0, 512, 1024);
    const dice = createDice(41);
    pen.filter = 'blur(16px)';
    for (let index = 0; index < 26; index++) {
      pen.globalAlpha = 0.05 + dice() * 0.12;
      pen.fillStyle = dice() > 0.45 ? '#000' : at(0.9);
      pen.beginPath();
      pen.ellipse(
        dice() * 512,
        200 + dice() * 640,
        90 + dice() * 170,
        8 + dice() * 20,
        dice() * 0.3 - 0.15,
        0,
        7,
      );
      pen.fill();
    }
    // Lead between small panes of glass.
    pen.filter = 'none';
    pen.globalAlpha = 0.62;
    pen.strokeStyle = '#000';
    pen.lineWidth = 2.4;
    pen.beginPath();
    for (let line = -14; line < 30; line++) {
      pen.moveTo(line * 40, 0);
      pen.lineTo(line * 40 + 560, 1024);
      pen.moveTo(line * 40, 0);
      pen.lineTo(line * 40 - 560, 1024);
    }
    pen.stroke();
  });
}

function paintStone(): CanvasTexture {
  const texture = paint(512, 512, (pen) => {
    const dice = createDice(23);
    pen.fillStyle = '#77787a';
    pen.fillRect(0, 0, 512, 512);
    for (let index = 0; index < 5000; index++) {
      pen.fillStyle = dice() > 0.5 ? `rgb(255 255 255 / ${dice() * 0.05})` : `rgb(0 0 0 / ${dice() * 0.13})`;
      pen.fillRect(dice() * 512, dice() * 512, 1 + dice() * 9, 1 + dice() * 5);
    }
    pen.strokeStyle = 'rgb(0 0 0 / 0.5)';
    pen.lineWidth = 3;
    for (let row = 0; row < 8; row++) {
      pen.strokeRect(-10, row * 64, 540, 64);
      for (let column = 0; column < 4; column++) {
        const x = column * 128 + (row % 2) * 64;
        pen.beginPath();
        pen.moveTo(x, row * 64);
        pen.lineTo(x, row * 64 + 64);
        pen.stroke();
      }
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  return texture;
}

/** The hall of the castle: a long wall of tall windows, pillars in front of it, and dust in the air. */
export class Hall {
  readonly body = new Group();
  private readonly motes: Points<BufferGeometry, PointsMaterial>;
  private readonly floats: { x: number; y: number; z: number; pace: number }[];

  constructor(house: House, from: number, to: number) {
    const [first, last] = [Math.floor(from / BAY) - 2, Math.ceil(to / BAY) + 2];
    const bays = Array.from({ length: last - first + 1 }, (_, index) => (first + index) * BAY);
    const stone = new MeshStandardMaterial({
      map: paintStone(),
      color: '#8b8f90',
      roughness: 0.94,
      metalness: 0,
    });
    stone.bumpMap = stone.map;
    stone.bumpScale = 1.4;

    // One bay of the wall with its window cut out, and thin bars of stone in the window.
    const bay = new Shape();
    bay.moveTo(-BAY / 2, FLOOR);
    bay.lineTo(BAY / 2, FLOOR);
    bay.lineTo(BAY / 2, 11);
    bay.lineTo(-BAY / 2, 11);
    bay.closePath();
    bay.holes.push(lancet(new Path(), 2.1, 2.2, -3.6));
    const wall = new ExtrudeGeometry(bay, {
      depth: 0.9,
      bevelEnabled: true,
      bevelSize: 0.14,
      bevelThickness: 0.2,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const uv = wall.getAttribute('uv') as BufferAttribute;
    for (let index = 0; index < uv.count; index++)
      uv.setXY(index, uv.getX(index) / 4.5, uv.getY(index) / 4.5);

    const frame = new Shape();
    lancet(frame, 2.12, 2.2, -3.62);
    for (const side of [-1, 1]) {
      const light = new Path();
      lancet(light, 0.86, 1.1, -3.5);
      const points = light.getPoints(16).map((point) => point.clone().setX(point.x + side * 1.02));
      frame.holes.push(new Path(points));
    }
    // A rose of four leaves above the two lights.
    const rose = Array.from({ length: 96 }, (_, index) => {
      const angle = -(index / 96) * Math.PI * 2;
      const reach = 0.5 + 0.3 * Math.abs(Math.cos(angle * 2)) ** 0.7;
      return new Vector2(Math.cos(angle) * reach, 3.38 + Math.sin(angle) * reach);
    });
    frame.holes.push(new Path(rose));
    const tracery = new ExtrudeGeometry(frame, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
      curveSegments: 24,
    });
    const sky = new PlaneGeometry(5.4, 11);
    const night = new MeshBasicMaterial({ map: paintSky(house), color: new Color(1.25, 1.25, 1.25) });

    const place = (
      geometry: BufferGeometry,
      material: MeshStandardMaterial | MeshBasicMaterial,
      z: number,
      shift = 0,
    ) => {
      const row = new InstancedMesh(geometry, material, bays.length);
      bays.forEach((x, index) => row.setMatrixAt(index, new Matrix4().makeTranslation(x + shift, 0, z)));
      row.frustumCulled = false;
      this.body.add(row);
      return row;
    };
    place(wall, stone, WALL);
    place(tracery, stone, WALL + 0.25);
    place(sky.translate(0, 1.2, 0), night, WALL - 0.4);

    // A pillar is a bundle of thin ones.
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2;
      const part = new CylinderGeometry(index % 2 ? 0.2 : 0.3, index % 2 ? 0.2 : 0.3, 18, 14).translate(
        Math.cos(angle) * 0.48,
        3.4,
        Math.sin(angle) * 0.48,
      );
      place(part, stone, WALL + 2.6, BAY / 2);
    }
    for (const [wide, y] of [
      [0.98, FLOOR + 0.3],
      [0.86, FLOOR + 0.75],
    ] as const) {
      place(new CylinderGeometry(wide, wide + 0.08, 0.5, 8).translate(0, y, 0), stone, WALL + 2.6, BAY / 2);
    }

    const floor = new Mesh(
      new PlaneGeometry((bays.length + 4) * BAY, 40),
      new MeshStandardMaterial({ color: '#1b1e1d', roughness: 0.32, metalness: 0.35 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((from + to) / 2, FLOOR, 6);
    floor.receiveShadow = true;
    this.body.add(floor);

    // Moonlight that falls into the hall, as air you can see.
    const beam = new MeshBasicMaterial({
      map: paint(256, 256, (pen) => {
        const across = pen.createLinearGradient(0, 0, 256, 0);
        across.addColorStop(0, '#000');
        across.addColorStop(0.3, '#8a8a8a');
        across.addColorStop(0.5, '#4a4a4a');
        across.addColorStop(0.7, '#9a9a9a');
        across.addColorStop(1, '#000');
        pen.fillStyle = across;
        pen.fillRect(0, 0, 256, 256);
        const down = pen.createLinearGradient(0, 0, 0, 256);
        down.addColorStop(0, '#000');
        down.addColorStop(0.22, 'rgb(0 0 0 / 0.12)');
        down.addColorStop(1, '#000');
        pen.fillStyle = down;
        pen.fillRect(0, 0, 256, 256);
      }),
      color: new Color(house.moon).multiplyScalar(0.2),
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    const ray = new PlaneGeometry(4.6, 13).translate(0, -4.6, 0).rotateX(-0.72).translate(0, 4.4, 0);
    place(ray, beam, WALL + 0.7);

    const dice = createDice(67);
    this.floats = Array.from({ length: MOTES }, () => ({
      x: (dice() - 0.5) * 22,
      y: -4 + dice() * 9,
      z: -5 + dice() * 11,
      pace: 0.3 + dice(),
    }));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(MOTES * 3), 3));
    this.motes = new Points(
      geometry,
      new PointsMaterial({
        color: new Color(house.moon),
        size: 0.022,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    this.motes.frustumCulled = false;
    this.body.add(this.motes);
  }

  /** The dust goes with the camera, so there is always some in the light. */
  step(time: number, x: number): void {
    const place = this.motes.geometry.getAttribute('position') as BufferAttribute;
    this.floats.forEach((mote, index) => {
      const drift = mote.x - x + Math.sin(time * 0.13 * mote.pace + index) * 0.7;
      const near = ((((drift + 11) % 22) + 22) % 22) - 11;
      place.setXYZ(index, x + near, mote.y + Math.sin(time * 0.19 * mote.pace + index * 2) * 0.5, mote.z);
    });
    place.needsUpdate = true;
  }
}
