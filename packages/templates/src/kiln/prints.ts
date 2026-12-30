import {
  BufferAttribute,
  type BufferGeometry,
  ExtrudeGeometry,
  Mesh,
  MeshPhysicalMaterial,
  Path,
  PerspectiveCamera,
  Scene,
  Shape,
  SRGBColorSpace,
} from 'three';

import { pause } from '../three/pause';
import { compile, render } from '../three/renderer';
import { createDice, paint } from '../three/paint';
import { GlazeMaterial } from './glaze-material';
import type { Studio } from './glazes';
import { PotGeometry } from './pot-geometry';
import { getDaylight, lightRoom } from './studio';

/** Small things are photographed once, and the page shows the pictures. Three of each glaze are enough. */
const TILE_KINDS = 15;
const [TILE_WIDE, TILE_HIGH, SET_BACK] = [0.8, 1.12, 0.62];
const [THICK, BEVEL] = [0.07, 0.022];

/** A picture as an address the page can use. Whoever asks for it also has to let go of it. */
async function toAddress(canvas: HTMLCanvasElement): Promise<string | null> {
  const picture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.92));
  return picture ? URL.createObjectURL(picture) : null;
}

function createTile(): BufferGeometry {
  const [x, y, corner] = [TILE_WIDE / 2, TILE_HIGH, 0.07];
  const outline = new Shape();
  outline.moveTo(-x + corner, 0);
  outline.lineTo(x - corner, 0).quadraticCurveTo(x, 0, x, corner);
  outline.lineTo(x, y - corner).quadraticCurveTo(x, y, x - corner, y);
  outline.lineTo(-x + corner, y).quadraticCurveTo(-x, y, -x, y - corner);
  outline.lineTo(-x, corner).quadraticCurveTo(-x, 0, -x + corner, 0);
  outline.holes.push(new Path().absarc(0, y - 0.13, 0.045, 0, Math.PI * 2, true));
  const tile = new ExtrudeGeometry(outline, {
    depth: THICK,
    bevelSize: BEVEL,
    bevelThickness: BEVEL,
    bevelSegments: 4,
    curveSegments: 10,
  });
  // Set away from the middle, as if cut from the wall of a large pot: the glaze runs over it evenly.
  tile.translate(0, 0, SET_BACK);
  const position = tile.getAttribute('position');
  const pot = new Float32Array(position.count * 4);
  for (let index = 0; index < position.count; index++) {
    pot[index * 4] = Math.max(0, position.getY(index)) / TILE_HIGH;
    // Glaze breaks along the rounded edges of a tile, and lies thick on its flat face.
    const isFace = position.getZ(index) > SET_BACK + THICK + BEVEL - 0.001;
    pot[index * 4 + 3] = isFace ? -0.12 : 0.5;
  }
  tile.setAttribute('pot', new BufferAttribute(pot, 4));
  return tile;
}

/** The test tiles of a studio: every glaze three times, as no two come out of the fire the same. */
export async function printTiles(studio: Studio): Promise<(string | null)[]> {
  const scene = new Scene();
  lightRoom(scene);
  const camera = new PerspectiveCamera(20, 5 / 7, 0.1, 20);
  camera.position.set(0, TILE_HIGH / 2, 3.62);
  const geometry = createTile();
  const tiles = Array.from({ length: TILE_KINDS }, (_, kind) => {
    const glaze = studio.glazes[kind % studio.glazes.length] ?? studio.glazes[0];
    const material = new GlazeMaterial({
      glaze,
      clay: studio.clay,
      fired: studio.fired,
      seed: kind * 3.71 + 1.3,
    });
    material.uniforms.uLine.value = 0.26;
    const tile = new Mesh(geometry, material);
    tile.rotation.y = -0.16;
    tile.position.set(Math.sin(0.16) * SET_BACK, 0, -Math.cos(0.16) * SET_BACK);
    return tile;
  });
  // All of them share what the graphics card builds for the first. It is kept until the last is done.
  const [first] = tiles;
  if (first) {
    scene.add(first);
    await compile(scene, camera, { exposure: 1 });
    scene.remove(first);
  }
  const canvases: HTMLCanvasElement[] = [];
  for (const tile of tiles) {
    scene.add(tile);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [300, 420];
    const isDrawn = render(scene, camera, canvas, { exposure: 1 });
    scene.remove(tile);
    if (isDrawn) canvases.push(canvas);
    await pause();
  }
  for (const { material } of tiles) material.dispose();
  geometry.dispose();
  return Promise.all(canvases.map(toAddress));
}

/** How deep the stamp went, as light and dark. Soft edges, as clay gives a little. */
function paintStamp(letters: string, font: string) {
  const texture = paint(512, 512, (pen) => {
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, 512, 512);
    pen.filter = 'blur(2.5px)';
    pen.strokeStyle = pen.fillStyle = '#000';
    pen.lineWidth = 13;
    pen.beginPath();
    pen.arc(256, 256, 150, 0, Math.PI * 2);
    pen.stroke();
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    const size = letters.length > 2 ? 124 : letters.length === 2 ? 152 : 190;
    pen.font = `${size}px ${font}`;
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(letters);
    pen.fillText(letters, 256, 256 + (up - down) / 2);
    pen.filter = 'none';
    const dice = createDice(letters.length + 3);
    for (let index = 0; index < 900; index++) {
      pen.fillStyle = `rgb(0 0 0 / ${dice() * 0.1})`;
      pen.beginPath();
      pen.arc(dice() * 512, dice() * 512, dice() * 2.2, 0, 7);
      pen.fill();
    }
  });
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The mark a school leaves: its letters pressed into a round of fired clay. */
export async function printSeal(letters: string, font: string, studio: Studio): Promise<string | null> {
  const scene = new Scene();
  const sun = lightRoom(scene, 1.4);
  sun.position.set(-2.6, 2.1, 1.6);
  scene.environment = getDaylight();
  scene.environmentIntensity = 0.3;
  const stamp = paintStamp(letters, font);
  const clay = new MeshPhysicalMaterial({
    color: studio.fired,
    roughness: 0.88,
    bumpMap: stamp,
    bumpScale: 9,
  });
  const row = (radius: number, y: number) => ({ radius, y, at: 0, isInside: 0, bump: 0 });
  const edge = Array.from({ length: 9 }, (_, index) => {
    const turn = (index / 8) * (Math.PI / 2);
    return row(0.9 + Math.sin(Math.PI / 2 - turn) * 0.1, Math.sin(turn) * 0.1);
  });
  const slab = new PotGeometry([row(1, 0), ...edge, row(0.6, 0.103), row(0.0001, 0.1)], 96);
  const position = slab.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index++) {
    uv[index * 2] = position.getX(index) / 2.04 + 0.5;
    uv[index * 2 + 1] = 0.5 - position.getZ(index) / 2.04;
  }
  slab.setAttribute('uv', new BufferAttribute(uv, 2));
  scene.add(new Mesh(slab, clay));
  const camera = new PerspectiveCamera(20, 1, 0.1, 20);
  camera.position.set(0, 6.1, 0.001);
  camera.lookAt(0, 0, 0);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 320;
  await compile(scene, camera, { exposure: 1 });
  const isDrawn = render(scene, camera, canvas, { exposure: 1 });
  slab.dispose();
  clay.dispose();
  stamp.dispose();
  return isDrawn ? toAddress(canvas) : null;
}
