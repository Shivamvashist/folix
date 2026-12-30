import {
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  TorusGeometry,
  Vector2,
} from 'three';

import { castShadows } from '../three/act';
import { createDice, paint } from '../three/paint';
import type { Studio } from './glazes';

const lathe = (points: readonly (readonly [number, number])[], around = 96) =>
  new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    around,
  );

/** The top of the wheel: turned metal with the slip that has flown off the clay. */
function paintWheel(clay: string) {
  return paint(1024, 1024, (pen) => {
    const dice = createDice(11);
    pen.fillStyle = '#b9bcbe';
    pen.fillRect(0, 0, 1024, 1024);
    pen.translate(512, 512);
    for (let radius = 6; radius < 512; radius += 2.5) {
      pen.strokeStyle = `rgb(${dice() > 0.5 ? '255 255 255' : '60 64 70'} / ${0.05 + dice() * 0.11})`;
      pen.lineWidth = 1 + dice() * 1.6;
      pen.beginPath();
      pen.arc(0, 0, radius, 0, Math.PI * 2);
      pen.stroke();
    }
    for (const radius of [205, 300, 395, 480]) {
      pen.strokeStyle = 'rgb(40 44 50 / 0.5)';
      pen.lineWidth = 3;
      pen.beginPath();
      pen.arc(0, 0, radius, 0, Math.PI * 2);
      pen.stroke();
    }
    // Slip leaves the clay in arcs that trail behind the turn.
    pen.strokeStyle = pen.fillStyle = clay;
    pen.lineCap = 'round';
    for (let index = 0; index < 34; index++) {
      const radius = 300 + dice() * 190;
      const from = dice() * Math.PI * 2;
      pen.globalAlpha = 0.28 + dice() * 0.5;
      pen.lineWidth = 2 + dice() * 9;
      pen.beginPath();
      pen.arc(0, 0, radius, from, from + 0.05 + dice() * 0.42);
      pen.stroke();
    }
    for (let index = 0; index < 60; index++) {
      const [radius, angle] = [280 + dice() * 220, dice() * Math.PI * 2];
      pen.globalAlpha = 0.5 + dice() * 0.4;
      pen.beginPath();
      pen.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, 1.5 + dice() * 5, 0, Math.PI * 2);
      pen.fill();
    }
    // Two pins that hold a board in place.
    pen.globalAlpha = 1;
    for (const side of [-1, 1]) {
      pen.fillStyle = '#4b4f55';
      pen.beginPath();
      pen.arc(side * 440, 0, 11, 0, Math.PI * 2);
      pen.fill();
    }
  });
}

export type Wheel = { stand: Group; head: Mesh };

/** A wheel that stands on the table: a pan to catch the water, and the metal head that turns. */
export function createWheel(studio: Studio, table: number): Wheel {
  const stand = new Group();
  const enamel = new MeshPhysicalMaterial({
    color: studio.plaster,
    roughness: 0.42,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
  });
  const pan = new Mesh(
    lathe([
      [0, table],
      [1.42, table],
      [1.5, table + 0.03],
      [1.64, -0.1],
      [1.665, -0.02],
      [1.655, 0.02],
      [1.62, 0.02],
      [1.6, -0.03],
      [1.47, table + 0.12],
      [1.3, table + 0.09],
      [0, table + 0.09],
    ]),
    enamel,
  );
  const metal = new MeshStandardMaterial({ map: paintWheel(studio.clay), metalness: 0.62, roughness: 0.42 });
  const edge = new MeshStandardMaterial({ color: '#8f9396', metalness: 0.9, roughness: 0.35 });
  const head = new Mesh(new CylinderGeometry(1.16, 1.14, 0.075, 128), [edge, metal, edge]);
  head.position.y = -0.0375;
  stand.add(pan, head);
  castShadows(stand);
  return { stand, head };
}

/** A bucket of glaze, as tall as the pot is deep. `level` is where the glaze stands. */
export function createBucket(studio: Studio, table: number, level: number): Mesh {
  const bucket = new Mesh(
    lathe([
      [0, table],
      [1.06, table],
      [1.1, table + 0.03],
      [1.21, level + 0.16],
      [1.27, level + 0.19],
      [1.27, level + 0.225],
      [1.2, level + 0.225],
      [1.16, level + 0.16],
      [1.09, level - 0.3],
    ]),
    new MeshPhysicalMaterial({
      color: studio.plaster,
      roughness: 0.42,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    }),
  );
  // The worn edge of an enamel bucket.
  const rim = new Mesh(
    new TorusGeometry(1.235, 0.04, 14, 96),
    new MeshPhysicalMaterial({ color: studio.ink, roughness: 0.4, clearcoat: 0.6 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = level + 0.215;
  bucket.add(rim);
  castShadows(bucket);
  return bucket;
}

/** A plank with a grain that runs along it. */
export function paintWood(light = '#c9a57c', dark = '#8a6240') {
  return paint(1024, 512, (pen) => {
    const dice = createDice(29);
    pen.fillStyle = light;
    pen.fillRect(0, 0, 1024, 512);
    pen.strokeStyle = dark;
    for (let line = 0; line < 130; line++) {
      const y = dice() * 512;
      const sway = dice() * 16 - 8;
      pen.globalAlpha = 0.05 + dice() * 0.2;
      pen.lineWidth = 0.6 + dice() * 2.6;
      pen.beginPath();
      pen.moveTo(0, y);
      pen.bezierCurveTo(300, y + sway, 700, y - sway, 1024, y + sway * 0.6);
      pen.stroke();
    }
  });
}
