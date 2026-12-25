import type { PressField } from './loom';

/** One texel of the field covers about this many threads. */
const THREADS_PER_CELL = 3;
/** How far around the pointer the cloth moves, in cells. */
const REACH = 4.2;
/** Seconds until the threads have mostly sprung back, and until the brushed nap has faded. */
const SPRING_BACK = 0.5;
const NAP_FADE = 2.6;
/** Below these nobody can see that a thread is out of place, or that the nap was brushed. */
const STILL = 0.004;
const FADED = 0.02;

/** What has not come to rest yet: the threads themselves, or only the nap that was brushed. */
export type Settling = 'threads' | 'nap' | null;

export type Press = {
  field: PressField;
  /** A pointer moved over the cloth: position and movement, in threads. */
  stroke: (x: number, y: number, dx: number, dy: number) => void;
  /** Lets the cloth relax. Returns null once it lies flat. */
  settle: (seconds: number) => Settling;
};

/** What a hand does to cloth: pushes threads along, bunches them up ahead, and brushes the nap. */
export function createPress(columns: number, rows: number): Press {
  const width = Math.max(2, Math.ceil(columns / THREADS_PER_CELL));
  const height = Math.max(2, Math.ceil(rows / THREADS_PER_CELL));
  const [x, y, nap] = [0, 1, 2].map(() => new Float32Array(width * height)) as [
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const texels = new Uint8Array(width * height * 4).fill(128);

  function encode() {
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const at = row * width + column;
        // Threads closing up stand proud; threads pulled apart lie low.
        const bunched =
          (x[column > 0 ? at - 1 : at] ?? 0) -
          (x[column < width - 1 ? at + 1 : at] ?? 0) +
          (y[row > 0 ? at - width : at] ?? 0) -
          (y[row < height - 1 ? at + width : at] ?? 0);
        texels[at * 4] = toByte(x[at] ?? 0);
        texels[at * 4 + 1] = toByte(y[at] ?? 0);
        texels[at * 4 + 2] = toByte(bunched * 0.6);
        texels[at * 4 + 3] = toByte(nap[at] ?? 0);
      }
    }
  }

  return {
    field: { width, height, texels },
    stroke(threadX, threadY, dx, dy) {
      const [centreX, centreY] = [threadX / THREADS_PER_CELL, threadY / THREADS_PER_CELL];
      const span = Math.ceil(REACH * 2);
      for (let row = Math.max(0, Math.floor(centreY - span)); row < Math.min(height, centreY + span); row++) {
        for (
          let column = Math.max(0, Math.floor(centreX - span));
          column < Math.min(width, centreX + span);
          column++
        ) {
          const at = row * width + column;
          const distance = ((column + 0.5 - centreX) ** 2 + (row + 0.5 - centreY) ** 2) / REACH ** 2;
          const pull = Math.exp(-distance);
          x[at] = clamp((x[at] ?? 0) + dx * pull * 0.09);
          y[at] = clamp((y[at] ?? 0) + dy * pull * 0.09);
          nap[at] = clamp((nap[at] ?? 0) + (dx + dy) * pull * 0.035);
        }
      }
    },
    settle(seconds) {
      const [spring, fade] = [Math.exp(-seconds / SPRING_BACK), Math.exp(-seconds / NAP_FADE)];
      let [pushed, brushed] = [0, 0];
      for (let at = 0; at < x.length; at++) {
        x[at] = (x[at] ?? 0) * spring;
        y[at] = (y[at] ?? 0) * spring;
        nap[at] = (nap[at] ?? 0) * fade;
        pushed = Math.max(pushed, Math.abs(x[at] ?? 0), Math.abs(y[at] ?? 0));
        brushed = Math.max(brushed, Math.abs(nap[at] ?? 0));
      }
      if (pushed < STILL) for (const channel of [x, y]) channel.fill(0);
      if (brushed < FADED) nap.fill(0);
      encode();
      if (pushed >= STILL) return 'threads';
      return brushed >= FADED ? 'nap' : null;
    },
  };
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value));
const toByte = (value: number) => Math.round(128 + clamp(value) * 127);
