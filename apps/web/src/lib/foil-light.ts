import type { PointerEvent } from 'react';

/**
 * For something with foil on it: the light follows the pointer, and the thing leans a little towards it.
 * Sets `--foil`, `--lean-x` and `--lean-y` on the element. The styles are in globals.css.
 */
export const FOIL_HANDLERS = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return;
    const element = event.currentTarget;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    element.dataset.lit = '';
    element.style.setProperty('--foil', x.toFixed(3));
    element.style.setProperty('--lean-x', (x * 2 - 1).toFixed(3));
    element.style.setProperty('--lean-y', (y * 2 - 1).toFixed(3));
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    const element = event.currentTarget;
    delete element.dataset.lit;
    for (const name of ['--foil', '--lean-x', '--lean-y']) element.style.removeProperty(name);
  },
};
