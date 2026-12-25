import { describe, expect, it } from 'vitest';

import { createPress, type Settling } from './press';

const FRAME = 1 / 60;
const FLAT = 128;

describe('createPress', () => {
  it('has nothing to do while nobody touches the cloth', () => {
    const press = createPress(200, 80);
    expect(press.settle(FRAME)).toBeNull();
    expect(press.field.texels.every((texel) => texel === FLAT)).toBe(true);
  });

  it('springs back first, lets the nap fade after that, and then lies flat', () => {
    const press = createPress(200, 80);
    for (let step = 0; step < 30; step++) press.stroke(60 + step * 2, 40, 12, 2);
    const seconds: Record<Exclude<Settling, null>, number> = { threads: 0, nap: 0 };
    const order: Settling[] = [];
    for (let frame = 0; frame < 60 * 20; frame++) {
      const settling = press.settle(FRAME);
      if (order.at(-1) !== settling) order.push(settling);
      if (settling === null) break;
      seconds[settling] += FRAME;
    }
    expect(order).toEqual(['threads', 'nap', null]);
    expect(seconds.threads).toBeLessThan(3.5);
    expect(seconds.threads + seconds.nap).toBeLessThan(11);
    expect(press.field.texels.every((texel) => texel === FLAT)).toBe(true);
  });
});
