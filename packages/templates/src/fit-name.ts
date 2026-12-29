/** How wide a letter is in a wide display font, in ems, near enough to fit a name to a line. */
function toWidth(letter: string): number {
  if (/[ilj.,'’|!]/.test(letter)) return 0.36;
  if (/[mwMW@]/.test(letter)) return 1.04;
  if (/[A-Z0-9&]/.test(letter)) return 0.84;
  if (/[ftr]/.test(letter)) return 0.5;
  // Chinese, Japanese and Korean characters are as wide as they are tall.
  return (letter.codePointAt(0) ?? 0) > 0x2e80 ? 1.05 : 0.7;
}

const SPACE = 0.3;
const measure = (text: string) => [...text].reduce((sum, letter) => sum + toWidth(letter), 0);

/** Splits words over `count` lines so that the longest line is as short as it can be. */
export function breakLines(words: readonly string[], count: number): string[] {
  const [first = '', ...rest] = words;
  if (count <= 1 || rest.length === 0) return [words.join(' ')];
  let best: string[] = [words.join(' ')];
  for (let at = 1; at <= words.length - count + 1; at++) {
    const lines = [[first, ...words.slice(1, at)].join(' '), ...breakLines(words.slice(at), count - 1)];
    if (longest(lines) < longest(best)) best = lines;
  }
  return best;
}

function longest(lines: readonly string[]): number {
  return Math.max(
    ...lines.map((line) => measure(line.replaceAll(' ', '')) + SPACE * (line.split(' ').length - 1)),
  );
}

export type FittedName = {
  lines: string[];
  /** Font size as a share of the container's width (`cqi`). */
  size: number;
};

type Room = {
  /** Width to fill and height to stay within, both in hundredths of the container's width. */
  width: number;
  height: number;
  smallest: number;
  /** How wide the font runs next to a wide display font (`HEADING_FONTS`, `letter`). */
  letter: number;
};

const MAX_LINES = 4;
const MAX_WORDS = 12;
const LINE_HEIGHT = 0.9;

/** The biggest a name can be set in the room it has, on however many lines that takes. */
export function fitName(name: string, room: Room): FittedName {
  const all = name.trim().split(/\s+/).filter(Boolean);
  // Trying every way to break a very long name is slow: past this many words, the rest stay together.
  const words =
    all.length > MAX_WORDS ? [...all.slice(0, MAX_WORDS - 1), all.slice(MAX_WORDS - 1).join(' ')] : all;
  let best: FittedName = { lines: [name], size: room.smallest };
  for (let count = 1; count <= Math.min(MAX_LINES, words.length); count++) {
    const lines = breakLines(words, count);
    const size = Math.min(
      room.width / Math.max(1, longest(lines) * room.letter),
      room.height / (count * LINE_HEIGHT),
    );
    if (size > best.size) best = { lines, size };
  }
  return { ...best, size: Math.round(best.size * 100) / 100 };
}

/**
 * A font size at which the longest word of a title still fits on one line, as CSS. `letter` is
 * how wide the font runs, as in `fitName`; `share` is the room it has in `cqi`, and `rem` the
 * most it ever gets. Goes with the size the design asks for: `min(var(--fit), 5rem)`.
 */
export function fitLongestWord(text: string, letter: number, share: number, rem: number): string {
  const wide = Math.max(1, ...text.split(/\s+/).map(measure)) * letter;
  return `min(${(share / wide).toFixed(2)}cqi, ${(rem / wide).toFixed(2)}rem)`;
}
