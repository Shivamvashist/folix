/** Small shapes the scenes are cut from, in the units of the book, y up. */

type Context = CanvasRenderingContext2D;

export const circle = (x: number, y: number, r: number) => (path: Context) => {
  path.moveTo(x + r, y);
  path.arc(x, y, r, 0, Math.PI * 2);
};

export const box =
  (x: number, y: number, width: number, height: number, round = 0) =>
  (path: Context) => {
    path.roundRect(x, y, width, height, round);
  };

export const polygon =
  (...points: readonly (readonly [number, number])[]) =>
  (path: Context) => {
    points.forEach(([x, y], index) => (index === 0 ? path.moveTo(x, y) : path.lineTo(x, y)));
    path.closePath();
  };

/** Soft ground from one side to the other: a hill for every height given. */
export const hills =
  (width: number, heights: readonly number[], base = 0) =>
  (path: Context) => {
    const step = (width * 2) / Math.max(1, heights.length - 1);
    const at = (index: number) => [-width + index * step, heights[index] ?? 0] as const;
    path.moveTo(-width, base);
    path.lineTo(...at(0));
    for (let index = 1; index < heights.length; index++) {
      const [fromX, fromY] = at(index - 1);
      const [x, y] = at(index);
      path.bezierCurveTo(fromX + step / 2, fromY, x - step / 2, y, x, y);
    }
    path.lineTo(width, base);
    path.closePath();
  };

export const cloud = (x: number, y: number, size: number) => (path: Context) => {
  for (const [dx, dy, r] of [
    [-0.62, 0, 0.36],
    [-0.12, 0.2, 0.5],
    [0.42, 0.04, 0.4],
    [0.82, -0.06, 0.26],
  ] as const) {
    path.moveTo(x + (dx + r) * size, y + dy * size);
    path.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
  }
  path.rect(x - 0.7 * size, y - 0.34 * size, 1.55 * size, 0.34 * size);
};

export const star =
  (x: number, y: number, r: number, points = 5) =>
  (path: Context) => {
    for (let index = 0; index < points * 2; index++) {
      const angle = Math.PI / 2 + (index * Math.PI) / points;
      const radius = index % 2 === 0 ? r : r * 0.45;
      const [px, py] = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      if (index === 0) path.moveTo(px, py);
      else path.lineTo(px, py);
    }
    path.closePath();
  };

/** The same list of numbers for the same word, so a scene looks the same every time it is made. */
export function createDice(seed: string): () => number {
  let state = [...seed].reduce((sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) >>> 0, 7);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
