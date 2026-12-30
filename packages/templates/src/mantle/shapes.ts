import type { BufferGeometry } from 'three';

import { pause } from '../three/pause';
import { createHood, createMantle } from './cloth';
import { createCollar } from './collar';
import { createPlateGeometry } from './plates';
import type { Plate } from './visage';

/** The large pieces of a figure. They are the same in every hall: only what they are made of differs. */
export type Shapes = {
  plates: Record<Plate, BufferGeometry>;
  hood: BufferGeometry;
  mantle: BufferGeometry;
  collar: BufferGeometry;
};

async function make(): Promise<Shapes> {
  const plates = {
    brow: await createPlateGeometry('brow'),
    left: await createPlateGeometry('left'),
    right: await createPlateGeometry('right'),
    mouth: await createPlateGeometry('mouth'),
  };
  const hood = createHood();
  await pause();
  const mantle = createMantle();
  await pause();
  const collar = createCollar();
  await pause();
  return { plates, hood, mantle, collar };
}

let kept: Promise<Shapes> | undefined;

/**
 * Made once, a piece at a time, and kept: another accent or a second preview starts at once. A hall that
 * is taken down frees them on the graphics card, and three.js sends them there again for the next one.
 */
export const getShapes = () => (kept ??= make());
