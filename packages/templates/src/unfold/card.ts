import type { Fold } from './fold';
import type { Pen } from './pen';

/** One card of a scene: where it is glued, and what is cut from it. */
export type Card = Fold & { draw: (pen: Pen) => void };

/** Cards behind lean away and fold towards the reader, cards in front the other way, so all of them fit in the book. */
export const BACK = { spread: 1.36, lean: -1 } as const;
export const FRONT = { spread: 1.3, lean: 1 } as const;

/** Where the layers of a scene stand, from the back to the front. */
export const DEPTHS = [-1.05, -0.62, -0.2, 0.2] as const;
export const place = (layer: number, width: number, height: number) => ({
  ...(layer < 2 ? BACK : FRONT),
  z: DEPTHS[layer] ?? 0,
  width,
  height,
});
