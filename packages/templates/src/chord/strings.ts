import { getPlace, type StringOf } from './tuning';

/** The colours the strings are drawn with, as the page has them. */
export type StringColours = {
  edge: string;
  /** Shines through a string that belongs to what is being played. */
  core: string;
};

type Motion = {
  /** How far the string swings now, in pixels. */
  swing: number;
  /** Where it is in its swing, in radians. */
  phase: number;
  /** Where it was touched, from 0 at the top to 1 at the bottom. */
  at: number;
};

const FURTHEST = 15;
/** How fast a swing dies down, for each second. */
const FADE = 2.3;
const STILL = 0.12;

/**
 * Strings from the top of the window to the bottom. A swing is drawn the way an eye sees it: the
 * string where it is now, and a blur as wide as it swings.
 */
export class Strings {
  private readonly strings: readonly StringOf[];
  private readonly motions: Motion[];
  private lit: ReadonlySet<number> = new Set();

  constructor(strings: readonly StringOf[]) {
    this.strings = strings;
    this.motions = strings.map(() => ({ swing: 0, phase: 0, at: 0.5 }));
  }

  /** The strings that belong to what is being played. The others step back. */
  light(chord: readonly number[]) {
    this.lit = new Set(chord);
  }

  pluck(index: number, at: number, force: number) {
    const motion = this.motions[index];
    if (!motion) return;
    motion.swing = Math.min(FURTHEST, Math.max(motion.swing, 4 + force * FURTHEST));
    motion.at = Math.min(0.92, Math.max(0.08, at));
    motion.phase = Math.PI / 2;
  }

  /** Moves everything on. False when all strings are at rest. */
  step(time: number): boolean {
    let isMoving = false;
    this.motions.forEach((motion, index) => {
      if (motion.swing === 0) return;
      // Thin strings swing faster and rest sooner.
      const lightness = index / this.strings.length;
      motion.phase += time * (44 + lightness * 36);
      motion.swing *= Math.exp(-time * (FADE + lightness * 1.6));
      if (motion.swing < STILL) motion.swing = 0;
      else isMoving = true;
    });
    return isMoving;
  }

  draw(context: CanvasRenderingContext2D, width: number, height: number, colours: StringColours) {
    context.clearRect(0, 0, width, height);
    this.strings.forEach(({ weight }, index) => {
      const x = getPlace(index, this.strings.length) * width;
      const { swing, phase, at } = this.motions[index] ?? { swing: 0, phase: 0, at: 0.5 };
      const isLit = this.lit.has(index);
      const thick = 1 + weight * 3 + (isLit ? 1.4 : 0);
      context.globalAlpha = this.lit.size > 0 && !isLit ? 0.32 : 1;

      const bend = (by: number) => {
        // Two curves that meet where the string was touched, so it bows there and not in the middle.
        const y = at * height;
        context.moveTo(x, -2);
        context.bezierCurveTo(x, y * 0.5, x + by, y * 0.6, x + by, y);
        context.bezierCurveTo(x + by, y + (height - y) * 0.4, x, y + (height - y) * 0.5, x, height + 2);
      };
      if (swing > 1) {
        const strength = context.globalAlpha;
        context.strokeStyle = colours.edge;
        for (const [reach, alpha] of [
          [1, 0.16],
          [0.66, 0.12],
          [0.33, 0.1],
        ] as const) {
          for (const side of [-1, 1]) {
            context.globalAlpha = strength * alpha;
            context.lineWidth = thick + swing * 0.5;
            context.beginPath();
            bend(swing * reach * side);
            context.stroke();
          }
        }
        context.globalAlpha = strength;
      }
      context.beginPath();
      bend(Math.sin(phase) * swing);
      context.strokeStyle = colours.edge;
      context.lineWidth = isLit ? thick + 3 : thick;
      context.stroke();
      if (!isLit) return;
      context.strokeStyle = colours.core;
      context.lineWidth = thick - 0.4;
      context.stroke();
    });
    context.globalAlpha = 1;
  }
}

/** The strings a pointer passed on its way from one place to another, in the order it met them. */
export function getCrossed(from: number, to: number, count: number): number[] {
  const crossed: number[] = [];
  for (let index = 0; index < count; index++) {
    const place = getPlace(index, count);
    if (place > Math.min(from, to) && place <= Math.max(from, to)) crossed.push(index);
  }
  return from <= to ? crossed : crossed.reverse();
}
