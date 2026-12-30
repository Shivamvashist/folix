import { describe, expect, it } from 'vitest';

import { makePluck } from './sound';

const RATE = 8000;
/** Noise that is the same every time. */
function createNoise() {
  let state = 7;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
const loudest = (samples: Float32Array, from: number, to: number) =>
  Math.max(...samples.slice(from * RATE, to * RATE).map(Math.abs));

describe('makePluck', () => {
  it('rings, fades and ends in silence', () => {
    const samples = makePluck(200, RATE, createNoise());
    expect(loudest(samples, 0, 0.1)).toBeGreaterThan(0.1);
    expect(loudest(samples, 1, 1.2)).toBeLessThan(loudest(samples, 0, 0.2));
    expect(Math.abs(samples.at(-1) ?? 1)).toBeCloseTo(0);
  });

  it('repeats at its pitch', () => {
    const pitch = 200;
    const samples = makePluck(pitch, RATE, createNoise());
    const loop = RATE / pitch;
    const match = (by: number) => {
      let sum = 0;
      for (let at = 800; at < 1600; at++) sum += (samples[at] ?? 0) * (samples[at + by] ?? 0);
      return sum;
    };
    expect(match(loop)).toBeGreaterThan(match(Math.round(loop / 2)));
  });
});
