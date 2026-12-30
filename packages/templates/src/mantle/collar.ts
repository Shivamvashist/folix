import type { BufferGeometry } from 'three';

import { addWear, createSkin, step } from './skin';

/** Around the neck, between the mask and the cloth: four bands of iron that overlap like scales. */
export function createCollar(): BufferGeometry {
  const collar = createSkin(120, 72, (u, v) => {
    const angle = (u - 0.5) * Math.PI * 1.6;
    const band = Math.min(3, Math.floor(v * 4));
    const share = v * 4 - band;
    // Every band dips in front, and its lower edge stands off the one below it.
    const dip = 0.1 * Math.cos(angle) ** 3;
    const y = -1.02 - v * 0.62 - dip * step(v, 0, 0.6);
    const lip = 0.03 * share ** 2 - 0.012 * step(share, 0.94, 1);
    const wide = 0.435 + v ** 2 * 0.16 + lip;
    return [Math.sin(angle) * wide, y, 0.03 + Math.cos(angle) * (wide * 0.94)];
  });
  addWear(collar, 120, () => 0);
  return collar;
}
