import { breakLines, fitName } from '../fit-name';

/**
 * The greeting fills its line for any name. Anybody, Cameo's own font, runs from very narrow to
 * very wide, and every letter grows evenly in between, so the width that makes a line fit can be
 * worked out on the server. Widths below are in hundredths of an em, at 50% and at 150%.
 */
export const NARROWEST = 50;
export const WIDEST = 150;

const LETTERS: Record<string, readonly [number, number]> = {
  A: [38, 120],
  B: [37, 110],
  C: [37, 108],
  D: [37, 109],
  E: [25, 96],
  F: [25, 88],
  G: [37, 113],
  H: [37, 113],
  I: [19, 51],
  J: [37, 109],
  K: [38, 103],
  L: [25, 85],
  M: [60, 141],
  N: [48, 126],
  O: [37, 113],
  P: [37, 103],
  Q: [37, 113],
  R: [38, 105],
  S: [38, 110],
  T: [31, 107],
  U: [37, 114],
  V: [39, 112],
  W: [61, 161],
  X: [40, 110],
  Y: [40, 114],
  Z: [25, 100],
  ' ': [10, 43],
  ',': [21, 49],
  '.': [19, 37],
  "'": [15, 28],
  '-': [24, 75],
  '&': [48, 128],
};
const FIGURE = [37, 100] as const;
/** A letter from another font, which does not stretch: as wide as a wide one, to be safe. */
const FOREIGN = [100, 100] as const;

function getWidths(letter: string): readonly [number, number] {
  // Accents sit on top, so the plain letter says how wide it is.
  const plain = letter.normalize('NFD').charAt(0).toUpperCase();
  return LETTERS[plain] ?? (/\d/.test(plain) ? FIGURE : FOREIGN);
}

/** How wide a letter is in ems, at a width of the font in percent. */
export function getAdvance(letter: string, stretch: number): number {
  const [narrow, wide] = getWidths(letter);
  return (narrow + ((wide - narrow) * (stretch - NARROWEST)) / (WIDEST - NARROWEST)) / 100;
}

/** How much wider a letter gets for one percent more. */
export function getGrowth(letter: string): number {
  const [narrow, wide] = getWidths(letter);
  return (wide - narrow) / (WIDEST - NARROWEST) / 100;
}

const measure = (line: string, stretch: number) =>
  [...line].reduce((sum, letter) => sum + getAdvance(letter, stretch), 0);

export type Greeting = {
  lines: { text: string; /** Percent. Null in a font that has one width. */ stretch: number | null }[];
  /** Font size in hundredths of the container's width. */
  size: number;
};

type Room = { width: number; height: number };

/** Below this a line looks squeezed: better to use another line. */
const COMFORTABLE = 66;
const MOST_LINES = 4;
/** Capitals only, so a line is lower than usual. Between two lines the comma needs its
 * room: any closer and it looks like an accent on the letter below. */
const LINE = 0.78;
export const LEADING = 1;

/** How tall a number of lines is, in ems. */
export function getLinesHeight(count: number): number {
  return LINE + (count - 1) * LEADING;
}

/** Breaks a greeting into lines and makes each one exactly as wide as the room. */
export function fitGreeting(text: string, room: Room): Greeting {
  const words = text.trim().split(/\s+/);
  let best: { lines: string[]; size: number } = { lines: [text], size: 0 };
  for (let count = 1; count <= Math.min(MOST_LINES, words.length); count++) {
    const lines = breakLines(words, count);
    const widest = Math.max(...lines.map((line) => measure(line, COMFORTABLE)));
    const size = Math.min(room.width / widest, room.height / getLinesHeight(count));
    // A line more has to be worth it.
    if (size > best.size * 1.12) best = { lines, size };
  }
  const size = Math.round(best.size * 100) / 100;
  return {
    size,
    lines: best.lines.map((line) => {
      const growth = [...line].reduce((sum, letter) => sum + getGrowth(letter), 0);
      const missing = room.width / size - measure(line, NARROWEST);
      const stretch = growth === 0 ? NARROWEST : NARROWEST + missing / growth;
      return { text: line, stretch: Math.round(Math.min(WIDEST, Math.max(NARROWEST, stretch)) * 10) / 10 };
    }),
  };
}

/** The same for a font the owner picked: as big as it fits, with lines as long as they are. */
export function fitPlainGreeting(text: string, room: Room, letter: number): Greeting {
  const { lines, size } = fitName(text.toUpperCase(), { ...room, letter, smallest: 5 });
  return { size, lines: lines.map((line) => ({ text: line, stretch: null })) };
}
