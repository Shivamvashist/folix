import { type Papers } from './palette';
import { cloud, createDice, hills, polygon, star } from './shapes';
import type { Ground } from './spreads';

/** A page of the book, in its own units: from the spine to the edge, and from the top to the bottom. */
export const PAGE = { width: 3, depth: 4 } as const;

/** How sharp the pages are printed, in pixels for each unit. */
const DENSITY = 128;

type Context = CanvasRenderingContext2D;

function print(width: number, draw: (context: Context) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width * DENSITY;
  canvas.height = PAGE.depth * DENSITY;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  // The spine is in the middle at the bottom, and y goes up, as it does for the cards.
  context.translate(canvas.width / 2, canvas.height);
  context.scale(DENSITY, -DENSITY);
  draw(context);
  return canvas;
}

const fill = (context: Context, colour: string, path: (context: Context) => void) => {
  context.fillStyle = colour;
  context.beginPath();
  path(context);
  context.fill();
};

/** Two facing pages: a margin of bare card, and the ground the scene stands on. */
export function printGround(ground: Ground, papers: Papers, seed: string): HTMLCanvasElement {
  const { pale, accent, far, deep, sun } = papers;
  const { width, depth } = PAGE;
  const dice = createDice(seed);
  return print(width * 2, (context) => {
    context.fillStyle = pale;
    context.fillRect(-width, 0, width * 2, depth);
    context.beginPath();
    context.roundRect(-width + 0.13, 0.13, width * 2 - 0.26, depth - 0.26, 0.16);
    context.clip();
    context.fillStyle = ground === 'meadow' ? accent : ground === 'water' ? deep : far;
    context.fillRect(-width, 0, width * 2, depth);

    if (ground === 'water') {
      context.strokeStyle = accent;
      context.lineWidth = 0.05;
      context.lineCap = 'round';
      for (let row = 0.35; row < depth; row += 0.42) {
        for (let x = -width + dice() * 0.8; x < width; x += 1 + dice() * 0.7) {
          context.beginPath();
          context.moveTo(x, row);
          context.quadraticCurveTo(x + 0.14, row + 0.12, x + 0.28, row);
          context.quadraticCurveTo(x + 0.42, row - 0.12, x + 0.56, row);
          context.stroke();
        }
      }
    }
    if (ground === 'meadow') {
      // A path up to the scene, and tufts of grass beside it.
      fill(context, pale, polygon([-0.62, 0], [0.62, 0], [0.24, 1.7], [-0.24, 1.7]));
      for (let tuft = 0; tuft < 46; tuft++) {
        const x = (dice() * 2 - 1) * (width - 0.3);
        const y = 0.3 + dice() * (depth - 0.6);
        if (Math.abs(x) < 0.85 && y < 1.8) continue;
        fill(
          context,
          tuft % 7 === 0 ? sun : deep,
          polygon([x - 0.05, y], [x - 0.02, y + 0.13], [x + 0.01, y], [x + 0.06, y + 0.1], [x + 0.06, y]),
        );
      }
    }
    if (ground === 'paved') {
      fill(context, deep, (path) => path.rect(-width, 0.42, width * 2, 0.72));
      for (let x = -width + 0.12; x < width; x += 0.5) {
        fill(context, sun, (path) => path.rect(x, 0.755, 0.27, 0.05));
      }
      context.globalAlpha = 0.45;
      for (let row = 0; row < 7; row++) {
        for (let x = -width + (row % 2) * 0.2; x < width; x += 0.4) {
          fill(context, pale, (path) => path.roundRect(x, 1.3 + row * 0.38, 0.36, 0.33, 0.04));
        }
      }
      context.globalAlpha = 1;
    }
    if (ground === 'sky') {
      for (let at = 0; at < 9; at++) {
        const [x, y] = [(dice() * 2 - 1) * 2.5, 0.35 + (at / 9) * (depth - 0.6)];
        fill(context, pale, at % 2 === 0 ? cloud(x, y, 0.3 + dice() * 0.22) : star(x, y, 0.12));
      }
    }
    // The fold swallows a little light.
    const shade = context.createLinearGradient(-0.4, 0, 0.4, 0);
    shade.addColorStop(0, 'rgb(0 0 0 / 0)');
    shade.addColorStop(0.5, 'rgb(0 0 0 / 0.2)');
    shade.addColorStop(1, 'rgb(0 0 0 / 0)');
    context.fillStyle = shade;
    context.fillRect(-0.4, 0, 0.8, depth);
  });
}

/** The front of the book. Its left edge is the spine. */
export function printCover(name: string, papers: Papers, font: string): HTMLCanvasElement {
  const { pale, accent, far, deep, pop, sun, ink } = papers;
  const { width, depth } = PAGE;
  return print(width, (context) => {
    const half = width / 2;
    context.fillStyle = pop;
    context.fillRect(-half, 0, width, depth);
    context.save();
    context.beginPath();
    context.roundRect(-half + 0.42, 0.24, width - 0.66, depth - 0.48, 0.14);
    context.fillStyle = pale;
    context.fill();
    context.clip();
    context.translate(0.09, 0);
    fill(context, sun, (path) => path.arc(0, 1.35, 0.72, 0, Math.PI * 2));
    fill(context, far, hills(half, [1, 1.45, 0.9, 1.3, 1]));
    fill(context, accent, hills(half, [1.1, 0.75, 1.02, 0.6, 0.95]));
    fill(context, deep, hills(half, [0.45, 0.72, 0.4, 0.62, 0.42]));
    context.restore();
    fill(context, ink, (path) => path.rect(-half, 0, 0.2, depth));

    const words = name.split(/\s+/).slice(0, 4);
    context.fillStyle = ink;
    context.textAlign = 'center';
    context.save();
    context.translate(0.09, depth - 0.92);
    words.forEach((word, index) => {
      context.save();
      context.translate(0, -index * (words.length > 2 ? 0.45 : 0.58));
      const size = words.length > 2 ? 48 : 62;
      context.font = `${size}px ${font}`;
      const fit = Math.min(1, 205 / Math.max(1, context.measureText(word).width)) / 100;
      context.scale(fit, -fit);
      context.fillText(word, 0, 0);
      context.restore();
    });
    context.restore();
  });
}
